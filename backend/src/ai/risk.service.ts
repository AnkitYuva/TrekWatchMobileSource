import { Inject, Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import type Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS } from '../common/redis.module';
import { RiskRequestDto } from './dto';

const WEATHER_BASE = process.env.WEATHER_BASE_URL || 'https://api.open-meteo.com/v1';

export interface RiskFactor {
  name: string;
  level: 'low' | 'medium' | 'high';
  detail: string;
}

export interface RiskResult {
  riskScore: number;
  safetyScore: number;
  level: 'Low' | 'Medium' | 'High' | 'Severe';
  summary: string;
  factors: RiskFactor[];
  recommendations: string[];
  bestWindow: string;
}

@Injectable()
export class RiskService {
  private readonly logger = new Logger(RiskService.name);
  private openai: OpenAI | null = null;

  constructor(
    private prisma: PrismaService,
    @Inject(REDIS) private redis: Redis,
  ) {
    const key = process.env.OPENAI_API_KEY;
    if (key) this.openai = new OpenAI({ apiKey: key });
  }

  private async fetchWeather(lat: number, lng: number) {
    const url =
      `${WEATHER_BASE}/forecast?latitude=${lat}&longitude=${lng}` +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,' +
      'wind_speed_10m,surface_pressure,cloud_cover' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,' +
      'precipitation_probability_max,wind_speed_10m_max' +
      '&timezone=auto&forecast_days=4';
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Weather fetch failed: ${res.status}`);
    return res.json();
  }

  private heuristicAssessment(trek: any, weather: any, dto: RiskRequestDto): RiskResult {
    const c = weather.current;
    const d = weather.daily;
    const factors: RiskFactor[] = [];

    const windKmh = Math.round(c.wind_speed_10m);
    factors.push({
      name: 'Wind',
      level: windKmh > 40 ? 'high' : windKmh > 25 ? 'medium' : 'low',
      detail: `${windKmh} km/h at basecamp`,
    });

    const rainProb = d.precipitation_probability_max?.[0] ?? 0;
    factors.push({
      name: 'Precipitation',
      level: rainProb > 60 ? 'high' : rainProb > 30 ? 'medium' : 'low',
      detail: `${rainProb}% chance of rain today`,
    });

    factors.push({
      name: 'Altitude',
      level: trek.maxAltitude > 4500 ? 'high' : trek.maxAltitude > 3500 ? 'medium' : 'low',
      detail: `Reaches ${trek.maxAltitude.toLocaleString()} m`,
    });

    factors.push({
      name: 'Difficulty',
      level: trek.difficulty === 'EXPERT' ? 'high' : trek.difficulty === 'HARD' ? 'medium' : 'low',
      detail: `Rated ${String(trek.difficulty).toLowerCase()}`,
    });

    const uv = d.uv_index_max?.[0] ?? 0;
    factors.push({
      name: 'UV exposure',
      level: uv >= 8 ? 'high' : uv >= 5 ? 'medium' : 'low',
      detail: `UV index ${Math.round(uv)} expected`,
    });

    const userExp = (dto.experience || 'beginner').toLowerCase();
    factors.push({
      name: 'Experience match',
      level:
        trek.difficulty === 'EXPERT' && !userExp.includes('expert')
          ? 'high'
          : trek.difficulty === 'HARD' && userExp.includes('beginner')
          ? 'high'
          : 'low',
      detail: `Trek difficulty ${trek.difficulty}, you reported ${userExp}`,
    });

    const score = factors.reduce(
      (s, f) => s + (f.level === 'high' ? 22 : f.level === 'medium' ? 12 : 4),
      0,
    );
    const riskScore = Math.min(100, score);
    const safetyScore = 100 - riskScore;
    const level: RiskResult['level'] =
      riskScore >= 75 ? 'Severe' : riskScore >= 50 ? 'High' : riskScore >= 25 ? 'Medium' : 'Low';

    const recommendations: string[] = [];
    if (rainProb > 50) recommendations.push('Carry rain gear and waterproof your pack.');
    if (windKmh > 35) recommendations.push('Expect strong winds at exposed ridges; secure tents.');
    if (trek.maxAltitude > 4000) recommendations.push('Acclimatize with rest days; carry Diamox after consulting a doctor.');
    if (uv >= 6) recommendations.push('Use SPF 50+ sunscreen and UV-rated sunglasses.');
    if (userExp.includes('beginner') && trek.difficulty !== 'EASY')
      recommendations.push('Consider a guide or join a group — terrain exceeds beginner skill.');
    if (recommendations.length === 0)
      recommendations.push('Conditions look favourable — keep your group within 50 m on exposed sections.');

    return {
      riskScore,
      safetyScore,
      level,
      summary: `Heuristic assessment from live weather + trek profile.`,
      factors,
      recommendations,
      bestWindow: rainProb < 30 && windKmh < 30 ? 'Today–tomorrow' : 'Wait for next clear window',
    };
  }

  private async aiAssessment(trek: any, weather: any, dto: RiskRequestDto): Promise<RiskResult> {
    if (!this.openai) return this.heuristicAssessment(trek, weather, dto);

    const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const prompt = [
      {
        role: 'system' as const,
        content:
          'You are a senior Himalayan trek safety analyst. Return ONLY valid JSON matching the schema. ' +
          'Scores are 0–100 (risk + safety must sum to 100). Levels: low | medium | high. ' +
          'Use the supplied live weather and trek profile.',
      },
      {
        role: 'user' as const,
        content: JSON.stringify({
          trek: {
            name: trek.name,
            difficulty: trek.difficulty,
            maxAltitude: trek.maxAltitude,
            region: `${trek.region}, ${trek.state}`,
            bestSeason: trek.bestSeason,
            warnings: trek.warnings,
          },
          weatherNow: weather.current,
          weatherDaily: weather.daily,
          user: { experience: dto.experience, fitness: dto.fitnessLevel },
        }),
      },
    ];

    try {
      const r = await this.openai.chat.completions.create({
        model,
        messages: prompt,
        response_format: { type: 'json_object' },
        temperature: 0.2,
      });
      const raw = r.choices[0]?.message?.content;
      if (!raw) throw new Error('empty completion');
      const parsed = JSON.parse(raw) as RiskResult;
      if (typeof parsed.riskScore !== 'number') throw new Error('schema mismatch');
      parsed.safetyScore = 100 - parsed.riskScore;
      return parsed;
    } catch (e) {
      this.logger.warn(`OpenAI risk failed, using heuristic: ${(e as Error).message}`);
      return this.heuristicAssessment(trek, weather, dto);
    }
  }

  async assess(userId: string, dto: RiskRequestDto) {
    const trek = await this.prisma.trek.findUnique({ where: { id: dto.trekId } });
    if (!trek) throw new Error('Trek not found');

    const cacheKey = `risk:${dto.trekId}:${dto.experience || 'na'}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return { ...JSON.parse(cached), cached: true };

    const weather = await this.fetchWeather(trek.basecampLat, trek.basecampLng);
    const result = await this.aiAssessment(trek, weather, dto);

    await this.prisma.aiRiskAssessment.create({
      data: {
        userId,
        trekId: dto.trekId,
        inputSnapshot: { weather: weather.current, daily: weather.daily, request: { ...dto } },
        riskScore: result.riskScore,
        safetyScore: result.safetyScore,
        level: result.level,
        factors: result.factors as any,
        recommendations: result.recommendations,
        model: this.openai ? process.env.OPENAI_MODEL || 'gpt-4o-mini' : 'heuristic',
      },
    });

    await this.redis.set(cacheKey, JSON.stringify(result), 'EX', 600);
    return { ...result, cached: false };
  }
}
