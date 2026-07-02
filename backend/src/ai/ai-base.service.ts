import { Inject, Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import type Redis from 'ioredis';
import { REDIS } from '../common/redis.module';

const WEATHER_BASE = process.env.WEATHER_BASE_URL || 'https://api.open-meteo.com/v1';

export interface AiCallOpts {
  system: string;
  user: unknown;
  cacheKey?: string;
  cacheTtlSeconds?: number;
  temperature?: number;
  /** Optional heuristic invoked when OpenAI is unavailable or returns malformed JSON. */
  heuristic?: () => Record<string, unknown>;
}

/**
 * Base class shared by every AI engine. Handles:
 *   - Redis caching
 *   - OpenAI chat completion with JSON-mode
 *   - Heuristic fallback when no API key or call fails
 *   - Weather pre-fetch via Open-Meteo
 */
@Injectable()
export class AiBaseService {
  protected readonly logger = new Logger(this.constructor.name);
  protected openai: OpenAI | null = null;
  protected model: string;

  constructor(@Inject(REDIS) protected redis: Redis) {
    const key = process.env.OPENAI_API_KEY;
    this.model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    if (key) this.openai = new OpenAI({ apiKey: key });
  }

  protected async fetchWeather(lat: number, lng: number, days = 7) {
    const url =
      `${WEATHER_BASE}/forecast?latitude=${lat}&longitude=${lng}` +
      '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,' +
      'wind_speed_10m,surface_pressure,cloud_cover' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,' +
      'precipitation_probability_max,wind_speed_10m_max' +
      `&timezone=auto&forecast_days=${days}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`weather ${res.status}`);
    return res.json();
  }

  /** Run a JSON-mode chat completion with cache + heuristic fallback. */
  async callJson<T extends Record<string, unknown>>(opts: AiCallOpts): Promise<T & { _source: 'cache' | 'ai' | 'heuristic' }> {
    if (opts.cacheKey) {
      const cached = await this.redis.get(opts.cacheKey);
      if (cached) return { ...JSON.parse(cached), _source: 'cache' } as T & { _source: 'cache' };
    }

    let result: T | null = null;
    let source: 'ai' | 'heuristic' = 'heuristic';

    if (this.openai) {
      try {
        const r = await this.openai.chat.completions.create({
          model: this.model,
          temperature: opts.temperature ?? 0.3,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: opts.system },
            { role: 'user', content: JSON.stringify(opts.user) },
          ],
        });
        const raw = r.choices[0]?.message?.content;
        if (raw) {
          result = JSON.parse(raw) as T;
          source = 'ai';
        }
      } catch (e) {
        this.logger.warn(`OpenAI call failed: ${(e as Error).message}`);
      }
    }

    if (!result && opts.heuristic) {
      result = opts.heuristic() as T;
      source = 'heuristic';
    }
    if (!result) result = {} as T;

    if (opts.cacheKey) {
      await this.redis.set(opts.cacheKey, JSON.stringify(result), 'EX', opts.cacheTtlSeconds ?? 600);
    }
    return { ...result, _source: source };
  }

  /** Free-form chat (no JSON enforced). Used by Companion + First Aid conversations. */
  async chat(messages: { role: 'system' | 'user' | 'assistant'; content: string }[]): Promise<string> {
    if (!this.openai) {
      return "I'm running in offline mode and can't reach the AI service right now. For altitude sickness: descend immediately, hydrate, and rest. If symptoms worsen, trigger SOS.";
    }
    try {
      const r = await this.openai.chat.completions.create({
        model: this.model,
        temperature: 0.4,
        messages,
      });
      return r.choices[0]?.message?.content || '';
    } catch (e) {
      this.logger.warn(`OpenAI chat failed: ${(e as Error).message}`);
      return 'AI service is temporarily unavailable. Please rely on cached guidance and contact your trek leader.';
    }
  }
}
