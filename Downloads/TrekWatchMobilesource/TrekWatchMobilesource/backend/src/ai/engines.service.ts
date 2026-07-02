import { Inject, Injectable } from '@nestjs/common';
import type Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { REDIS } from '../common/redis.module';
import { AiBaseService } from './ai-base.service';

/* ---------- shared payload types ---------- */
export interface TrekContext { trekId?: string; lat?: number; lng?: number; }
export interface UserCtx { experience?: string; fitness?: string; }

/* ===================================================================
 * 5. WEATHER INTELLIGENCE — multi-day window scoring
 * =================================================================== */
@Injectable()
export class WeatherIntelService extends AiBaseService {
  constructor(@Inject(REDIS) redis: Redis, private prisma: PrismaService) { super(redis); }

  async analyze(input: { lat: number; lng: number; days?: number }) {
    const w = await this.fetchWeather(input.lat, input.lng, input.days ?? 7);
    return this.callJson<{
      bestStartDay: string; worstDay: string; windows: { day: string; score: number; reason: string }[];
      stormProbability: number; advisory: string;
    }>({
      cacheKey: `wxai:${input.lat.toFixed(2)}:${input.lng.toFixed(2)}:${input.days}`,
      cacheTtlSeconds: 900,
      system: 'You are a Himalayan weather analyst. Return strict JSON with fields: bestStartDay, worstDay, windows[{day,score(0-100),reason}], stormProbability(0-100), advisory.',
      user: { weather: w.daily },
      heuristic: () => {
        const days = w.daily.time || [];
        const scores = days.map((d: string, i: number) => ({
          day: d,
          score: Math.max(0, 100 - (w.daily.precipitation_probability_max[i] ?? 0) - (w.daily.wind_speed_10m_max[i] ?? 0)),
          reason: `rain ${w.daily.precipitation_probability_max[i]}%, wind ${w.daily.wind_speed_10m_max[i]} km/h`,
        }));
        const best = scores.slice().sort((a: any, b: any) => b.score - a.score)[0];
        const worst = scores.slice().sort((a: any, b: any) => a.score - b.score)[0];
        return {
          bestStartDay: best?.day || days[0],
          worstDay: worst?.day || days[0],
          windows: scores,
          stormProbability: Math.max(...(w.daily.precipitation_probability_max || [0])),
          advisory: best?.score > 60 ? 'Good window opening up.' : 'No clear window — wait it out.',
        };
      },
    });
  }
}

/* ===================================================================
 * 6. TREK RECOMMENDATION
 * =================================================================== */
@Injectable()
export class RecommendationService extends AiBaseService {
  constructor(@Inject(REDIS) redis: Redis, private prisma: PrismaService) { super(redis); }

  async recommend(userId: string, input: { mood?: string; budget?: string; weekend?: boolean }) {
    const history = await this.prisma.trackingSession.findMany({
      where: { userId, status: 'COMPLETED' },
      include: { trek: true },
      take: 20,
    });
    const all = await this.prisma.trek.findMany({ where: { active: true } });
    const seen = new Set(history.map((h) => h.trekId));
    const candidates = all.filter((t) => !seen.has(t.id));

    return this.callJson<{
      picks: { trekSlug: string; reason: string; confidence: number }[];
    }>({
      cacheKey: `rec:${userId}:${input.mood || 'na'}:${input.budget || 'na'}:${input.weekend ? '1' : '0'}`,
      cacheTtlSeconds: 1800,
      system: 'You recommend Indian treks. Output JSON: { picks: [{trekSlug, reason, confidence(0-1)}] } using ONLY the supplied candidate slugs. Maximum 5 picks.',
      user: {
        completed: history.map((h) => h.trek?.slug),
        mood: input.mood, budget: input.budget, weekend: input.weekend,
        candidates: candidates.map((t) => ({ slug: t.slug, name: t.name, difficulty: t.difficulty, maxAltitude: t.maxAltitude, days: t.durationDays, state: t.state, season: t.bestSeason })),
      },
      heuristic: () => {
        const picks = candidates.slice(0, 5).map((c) => ({
          trekSlug: c.slug,
          reason: `${c.difficulty.toLowerCase()} trek in ${c.state} (${c.maxAltitude.toLocaleString()}m)`,
          confidence: 0.5,
        }));
        return { picks };
      },
    });
  }
}

/* ===================================================================
 * 7. SMART ALERTS — context-aware proactive notifications
 * =================================================================== */
@Injectable()
export class SmartAlertService extends AiBaseService {
  constructor(@Inject(REDIS) redis: Redis) { super(redis); }

  async analyze(input: { lat: number; lng: number; battery?: number; altitudeM?: number; experience?: string }) {
    const w = await this.fetchWeather(input.lat, input.lng, 2);
    return this.callJson<{
      alerts: { type: string; severity: 'info' | 'warn' | 'danger'; title: string; body: string }[];
    }>({
      system: 'You are an outdoor safety system. Output JSON: { alerts: [{type, severity, title, body}] } — only include alerts that are actionable RIGHT NOW. severity ∈ info|warn|danger.',
      user: { current: w.current, daily: w.daily, ...input },
      heuristic: () => {
        const alerts: { type: string; severity: 'info' | 'warn' | 'danger'; title: string; body: string }[] = [];
        if (input.battery != null && input.battery < 20)
          alerts.push({ type: 'battery', severity: 'warn', title: 'Low battery', body: 'Phone battery below 20% — switch to power-save and share location with the group before it dies.' });
        if (w.current.wind_speed_10m > 40)
          alerts.push({ type: 'wind', severity: 'warn', title: 'High winds', body: `${Math.round(w.current.wind_speed_10m)} km/h winds — avoid exposed ridges.` });
        if ((w.daily.precipitation_probability_max?.[0] ?? 0) > 70)
          alerts.push({ type: 'rain', severity: 'warn', title: 'Heavy rain expected', body: 'Carry waterproof shell and plan rest before evening.' });
        if (input.altitudeM != null && input.altitudeM > 4000)
          alerts.push({ type: 'altitude', severity: 'info', title: 'Above 4,000m', body: 'Hydrate every 30 min and watch for AMS symptoms.' });
        return { alerts };
      },
    });
  }
}

/* ===================================================================
 * 8. PACKING ASSISTANT
 * =================================================================== */
@Injectable()
export class PackingService extends AiBaseService {
  constructor(@Inject(REDIS) redis: Redis, private prisma: PrismaService) { super(redis); }

  async build(input: { trekId: string; days: number; season?: string }) {
    const trek = await this.prisma.trek.findUnique({ where: { id: input.trekId } });
    if (!trek) throw new Error('Trek not found');
    const w = await this.fetchWeather(trek.basecampLat, trek.basecampLng, Math.min(7, input.days));

    return this.callJson<{
      categories: { name: string; items: { item: string; qty: string; reason?: string }[] }[];
      totalWeightKg: number;
    }>({
      cacheKey: `pack:${input.trekId}:${input.days}:${input.season || 'na'}`,
      cacheTtlSeconds: 3600,
      system: 'You build a packing checklist for an Indian Himalayan trek. Output JSON: { categories: [{name, items:[{item, qty, reason}]}], totalWeightKg }. Group into Clothing, Shelter & Sleep, Safety & Navigation, Food & Hydration, Electronics, Personal.',
      user: { trek: { name: trek.name, altitude: trek.maxAltitude, difficulty: trek.difficulty, baseline: trek.essentialGear }, days: input.days, season: input.season, forecast: w.daily },
      heuristic: () => ({
        categories: [
          { name: 'Essentials (from trek profile)', items: trek.essentialGear.map((g) => ({ item: g, qty: '1', reason: 'Trek baseline' })) },
        ],
        totalWeightKg: 8 + input.days * 0.6,
      }),
    });
  }
}

/* ===================================================================
 * 9. COMPANION CHAT
 * =================================================================== */
@Injectable()
export class CompanionService extends AiBaseService {
  constructor(@Inject(REDIS) redis: Redis, private prisma: PrismaService) { super(redis); }

  async ask(userId: string, message: string, sessionId?: string) {
    let history: { role: 'user' | 'assistant'; content: string }[] = [];
    let session = sessionId ? await this.prisma.aiChatSession.findUnique({ where: { id: sessionId } }) : null;
    if (session) history = (session.messages as any) || [];

    const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
      { role: 'system', content: 'You are TrekBuddy — a friendly, concise outdoor companion for Indian treks. Give specific, actionable answers. If the question is medical or emergency, remind the user to also use the SOS button.' },
      ...history.slice(-10),
      { role: 'user', content: message },
    ];

    const reply = await this.chat(messages);

    const newMessages = [...history, { role: 'user' as const, content: message }, { role: 'assistant' as const, content: reply }];
    session = session
      ? await this.prisma.aiChatSession.update({ where: { id: session.id }, data: { messages: newMessages as any } })
      : await this.prisma.aiChatSession.create({ data: { userId, topic: 'companion', messages: newMessages as any } });

    return { sessionId: session.id, reply };
  }
}

/* ===================================================================
 * 10. FIRST AID — symptom triage
 * =================================================================== */
@Injectable()
export class FirstAidService extends AiBaseService {
  constructor(@Inject(REDIS) redis: Redis, private prisma: PrismaService) { super(redis); }

  async triage(userId: string, symptoms: string, altitudeM?: number) {
    const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
      {
        role: 'system',
        content:
          'You are a first-aid triage assistant for trekkers in the Indian Himalayas. ' +
          'Respond with: (1) likely condition(s), (2) IMMEDIATE actions in numbered list, (3) signs that require evacuation, (4) reminder that you are not a substitute for professional medical care. ' +
          'If symptoms suggest stroke, anaphylaxis, severe AMS, severe bleeding, or chest pain, START by telling them to trigger SOS now.',
      },
      { role: 'user', content: `Altitude: ${altitudeM ?? 'unknown'} m. Symptoms: ${symptoms}` },
    ];
    const reply = await this.chat(messages);
    await this.prisma.aiChatSession.create({
      data: { userId, topic: 'firstAid', messages: [{ role: 'user', content: symptoms }, { role: 'assistant', content: reply }] as any },
    });
    return { reply };
  }
}

/* ===================================================================
 * 11. ROUTE ADVISOR
 * =================================================================== */
@Injectable()
export class RouteAdvisorService extends AiBaseService {
  constructor(@Inject(REDIS) redis: Redis, private prisma: PrismaService) { super(redis); }

  async advise(input: { trekId: string; preference: 'fastest' | 'safest' | 'scenic' | 'least-crowded' }) {
    const trek = await this.prisma.trek.findUnique({ where: { id: input.trekId } });
    if (!trek) throw new Error('Trek not found');
    const hazards = await this.prisma.hazardReport.findMany({
      where: { trekId: input.trekId, createdAt: { gt: new Date(Date.now() - 30 * 24 * 3600 * 1000) } },
    });

    return this.callJson<{
      recommendation: string; waypoints: string[]; warnings: string[]; alternatives: string[];
    }>({
      cacheKey: `route:${input.trekId}:${input.preference}`,
      cacheTtlSeconds: 1800,
      system: 'You are a trek route advisor for the Indian Himalayas. Output JSON: { recommendation, waypoints[], warnings[], alternatives[] } tuned to the preference.',
      user: { trek: { name: trek.name, route: trek.route, warnings: trek.warnings }, preference: input.preference, recentHazards: hazards.map((h) => ({ kind: h.kind, description: h.description })) },
      heuristic: () => ({
        recommendation: `Use the standard route — ${trek.route.length} stops over ${trek.durationDays}.`,
        waypoints: trek.route,
        warnings: trek.warnings,
        alternatives: [],
      }),
    });
  }
}

/* ===================================================================
 * 12. FITNESS COACH — 30 day plan
 * =================================================================== */
@Injectable()
export class FitnessCoachService extends AiBaseService {
  constructor(@Inject(REDIS) redis: Redis, private prisma: PrismaService) { super(redis); }

  async plan(input: { trekId: string; currentFitness: string; weeksAvailable: number }) {
    const trek = await this.prisma.trek.findUnique({ where: { id: input.trekId } });
    if (!trek) throw new Error('Trek not found');

    return this.callJson<{
      summary: string;
      weeks: { week: number; focus: string; sessions: { day: string; workout: string; durationMin: number }[] }[];
      nutrition: string[];
    }>({
      cacheKey: `fitness:${input.trekId}:${input.currentFitness}:${input.weeksAvailable}`,
      cacheTtlSeconds: 86400,
      system: 'You are a trekking fitness coach. Output JSON: { summary, weeks:[{week, focus, sessions:[{day, workout, durationMin}]}], nutrition[] }. Build a progressive plan.',
      user: { trek: { name: trek.name, difficulty: trek.difficulty, altitude: trek.maxAltitude, days: trek.durationDays }, ...input },
      heuristic: () => {
        const weeks = Array.from({ length: input.weeksAvailable }, (_, i) => ({
          week: i + 1,
          focus: i < 2 ? 'Aerobic base' : i < 4 ? 'Hill repeats' : 'Loaded carries',
          sessions: [
            { day: 'Mon', workout: 'Easy run', durationMin: 30 },
            { day: 'Wed', workout: 'Stairs / hill repeats', durationMin: 40 },
            { day: 'Sat', workout: 'Long walk with 8 kg pack', durationMin: 90 },
          ],
        }));
        return {
          summary: `Progressive ${input.weeksAvailable}-week plan for ${trek.name}.`,
          weeks,
          nutrition: ['3 L water/day', '60 g protein/day', 'Cut alcohol 2 weeks before'],
        };
      },
    });
  }
}

/* ===================================================================
 * 13. TREND ANALYZER — internal analytics + AI summary
 * =================================================================== */
@Injectable()
export class TrendService extends AiBaseService {
  constructor(@Inject(REDIS) redis: Redis, private prisma: PrismaService) { super(redis); }

  async trending() {
    const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const grouped = await this.prisma.trackingSession.groupBy({
      by: ['trekId'],
      where: { startedAt: { gt: since }, trekId: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { trekId: 'desc' } },
      take: 10,
    });
    const treks = await this.prisma.trek.findMany({ where: { id: { in: grouped.map((g) => g.trekId!).filter(Boolean) } } });

    return this.callJson<{
      topTreks: { slug: string; trips: number; momentum: string }[];
      seasonalNote: string;
    }>({
      cacheKey: `trend:30d`,
      cacheTtlSeconds: 3600,
      system: 'You summarise trek-app analytics. Output JSON: { topTreks:[{slug, trips, momentum}], seasonalNote }.',
      user: { rows: grouped.map((g) => ({ slug: treks.find((t) => t.id === g.trekId)?.slug, trips: g._count._all })) },
      heuristic: () => ({
        topTreks: grouped.map((g) => ({
          slug: treks.find((t) => t.id === g.trekId)?.slug || g.trekId!,
          trips: g._count._all,
          momentum: 'steady',
        })),
        seasonalNote: 'Based on the last 30 days of completed tracking sessions.',
      }),
    });
  }
}
