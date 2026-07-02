import { useEffect, useState } from 'react';
import { ic, P } from '../icons';

interface WeatherData {
  temp: number;
  feelsLike: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  rainProb: number;
  pressure: number;
  visibility: number;
  uvIndex: number;
  cloudCover: number;
  windDir: number;
  isDay: boolean;
  locationName: string;
  hourly: { time: string; temp: number; code: number }[];
  daily: { day: string; high: number; low: number; code: number }[];
}

const WMO_CODES: Record<number, string> = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Icy fog', 51: 'Light drizzle', 53: 'Drizzle',
  55: 'Heavy drizzle', 56: 'Freezing drizzle', 57: 'Heavy freezing drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
  66: 'Freezing rain', 67: 'Heavy freezing rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains',
  80: 'Light showers', 81: 'Showers', 82: 'Heavy showers',
  85: 'Snow showers', 86: 'Heavy snow showers',
  95: 'Thunderstorm', 96: 'Thunderstorm + hail', 99: 'Severe thunderstorm',
};

function weatherIcon(code: number, isDay: boolean) {
  if (code <= 1) return isDay ? P.sun : P.cloud;
  if (code <= 3) return P.cloud;
  if (code <= 48) return P.eye;
  if (code <= 67) return P.drop;
  if (code <= 77) return P.snow;
  if (code <= 82) return P.drop;
  if (code <= 86) return P.snow;
  return P.alert;
}

function weatherColor(code: number) {
  if (code <= 1) return '#f5c850';
  if (code <= 3) return '#aeb9c9';
  if (code <= 48) return '#9fb0c6';
  if (code <= 67) return '#5fa0ff';
  if (code <= 77) return '#c4d5ff';
  if (code <= 82) return '#5fa0ff';
  if (code <= 86) return '#c4d5ff';
  return '#fca5a5';
}

function windDirection(deg: number) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function getUvLevel(uv: number): { label: string; color: string; bg: string } {
  if (uv <= 2) return { label: 'LOW', color: '#4ade80', bg: 'rgba(34,197,94,0.14)' };
  if (uv <= 5) return { label: 'MODERATE', color: '#f5b53f', bg: 'rgba(245,158,11,0.14)' };
  if (uv <= 7) return { label: 'HIGH', color: '#f59e0b', bg: 'rgba(245,158,11,0.2)' };
  if (uv <= 10) return { label: 'VERY HIGH', color: '#ef4444', bg: 'rgba(239,68,68,0.14)' };
  return { label: 'EXTREME', color: '#dc2626', bg: 'rgba(239,68,68,0.2)' };
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function Weather() {
  const [data, setData] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'today' | '5day'>('today');

  useEffect(() => {
    let cancelled = false;

    async function fetchWeather(lat: number, lon: number) {
      try {
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&zoom=12`,
        );
        const geoJson = await geoRes.json();
        const city =
          geoJson.address?.city ||
          geoJson.address?.town ||
          geoJson.address?.village ||
          geoJson.address?.suburb ||
          geoJson.address?.county ||
          'Your location';

        const wxRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
          `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,cloud_cover,is_day` +
          `&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max` +
          `&timezone=auto&forecast_days=6`,
        );
        const wx = await wxRes.json();
        if (cancelled) return;

        const c = wx.current;
        const now = new Date();
        const currentHour = now.getHours();

        const hourly: WeatherData['hourly'] = [];
        for (let i = 0; i < Math.min(24, wx.hourly.time.length); i++) {
          const t = new Date(wx.hourly.time[i]);
          if (t.getHours() >= currentHour || t.getDate() > now.getDate()) {
            const h = t.getHours();
            const label = h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`;
            hourly.push({ time: label, temp: Math.round(wx.hourly.temperature_2m[i]), code: wx.hourly.weather_code[i] });
            if (hourly.length >= 8) break;
          }
        }

        const daily: WeatherData['daily'] = [];
        for (let i = 1; i < wx.daily.time.length; i++) {
          const d = new Date(wx.daily.time[i] + 'T00:00:00');
          daily.push({
            day: DAY_NAMES[d.getDay()],
            high: Math.round(wx.daily.temperature_2m_max[i]),
            low: Math.round(wx.daily.temperature_2m_min[i]),
            code: wx.daily.weather_code[i],
          });
        }

        const visibility = c.cloud_cover < 20 ? 10 : c.cloud_cover < 50 ? 6 : c.cloud_cover < 80 ? 3 : 1.5;

        setData({
          temp: Math.round(c.temperature_2m),
          feelsLike: Math.round(c.apparent_temperature),
          condition: WMO_CODES[c.weather_code] || 'Unknown',
          humidity: Math.round(c.relative_humidity_2m),
          windSpeed: Math.round(c.wind_speed_10m),
          rainProb: wx.daily.precipitation_probability_max?.[0] ?? 0,
          pressure: Math.round(c.surface_pressure),
          visibility: Math.round(visibility * 10) / 10,
          uvIndex: wx.daily.uv_index_max?.[0] ?? 0,
          cloudCover: c.cloud_cover,
          windDir: c.wind_direction_10m,
          isDay: c.is_day === 1,
          locationName: city,
          hourly,
          daily,
        });
      } catch {
        if (!cancelled) setError('Failed to fetch weather data');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (!navigator.geolocation) {
      setError('Geolocation not supported');
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (p) => fetchWeather(p.coords.latitude, p.coords.longitude),
      () => {
        fetchWeather(12.9716, 77.5946);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );

    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="m-screen" style={{ padding: '6px 20px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 500 }}>
        <span style={{ width: 28, height: 28, border: '3px solid #1a2533', borderTopColor: '#388eff', borderRadius: '50%', display: 'inline-block', animation: 'mSpin 1s linear infinite' }} />
        <p style={{ color: '#5b6678', fontSize: 14, marginTop: 14 }}>Getting your weather...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="m-screen" style={{ padding: '6px 20px 20px' }}>
        <h1 className="tw-display" style={{ color: '#fff', fontSize: 22, fontWeight: 700, margin: '0 0 12px' }}>Weather</h1>
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 14, padding: 18, textAlign: 'center' }}>
          <p style={{ color: '#fca5a5', fontSize: 14 }}>{error || 'Could not load weather'}</p>
        </div>
      </div>
    );
  }

  const condCode = parseInt(Object.keys(WMO_CODES).find(k => WMO_CODES[Number(k)] === data.condition) || '0');
  const mainIcon = weatherIcon(condCode, data.isDay);
  const mainColor = weatherColor(condCode);
  const uv = getUvLevel(data.uvIndex);

  const metrics = [
    { label: 'Humidity', value: `${data.humidity}%`, icon: ic(P.drop, '#5fa0ff') },
    { label: 'Wind', value: `${data.windSpeed} km/h ${windDirection(data.windDir)}`, icon: ic(P.wind, '#5fa0ff') },
    { label: 'Rain prob.', value: `${data.rainProb}%`, icon: ic(P.drop, '#5fa0ff') },
    { label: 'Cloud cover', value: `${data.cloudCover}%`, icon: ic(P.cloud, '#aeb9c9') },
    { label: 'Pressure', value: `${data.pressure} hPa`, icon: ic(P.therm, '#5fa0ff') },
    { label: 'Visibility', value: `${data.visibility} km`, icon: ic(P.eye, '#5fa0ff') },
  ];

  return (
    <div className="m-screen" style={{ padding: '6px 20px 20px', position: 'relative' }}>
      {/* Background glow */}
      <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: `radial-gradient(circle, ${mainColor}15 0%, transparent 70%)`, pointerEvents: 'none' }} />

      <h1 className="tw-display" style={{ color: '#fff', fontSize: 22, fontWeight: 700, margin: '0 0 4px' }}>
        Weather
      </h1>
      <p style={{ color: '#7c8799', fontSize: 13, margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 6 }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#7c8799" strokeWidth={2}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></svg>
        {data.locationName}
      </p>

      {/* Main card */}
      <div style={{ background: 'linear-gradient(135deg,#0e2742,#0b1320)', border: '1px solid #1d3a5c', borderRadius: 22, padding: 22, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 18, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', right: -20, top: -20, width: 140, height: 140, background: `radial-gradient(circle, ${mainColor}30, transparent 70%)` }} />
        <span style={{ width: 64, height: 64, display: 'flex', flexShrink: 0 }}>{ic(mainIcon, mainColor)}</span>
        <div>
          <p className="tw-display" style={{ color: '#fff', fontSize: 42, fontWeight: 800, lineHeight: 1, margin: 0 }}>
            {data.temp}°C
          </p>
          <p style={{ color: '#cdd8e8', fontSize: 13, margin: '6px 0 0' }}>
            Feels like {data.feelsLike}° · {data.condition}
          </p>
        </div>
      </div>

      {/* UV Index bar */}
      <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: '12px 16px', marginBottom: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 18, height: 18, display: 'flex' }}>{ic(P.sun, '#f5c850')}</span>
          <span style={{ color: '#aeb9c9', fontSize: 13 }}>UV Index</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="tw-display" style={{ color: '#fff', fontSize: 17, fontWeight: 700 }}>{Math.round(data.uvIndex)}</span>
          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: uv.bg, color: uv.color }}>{uv.label}</span>
        </div>
      </div>

      {/* Tab toggle */}
      <div style={{ display: 'flex', background: 'rgba(56,142,255,0.08)', borderRadius: 12, padding: 4, marginBottom: 14, gap: 4 }}>
        {(['today', '5day'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{ flex: 1, padding: '8px 0', borderRadius: 9, border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', transition: 'background .15s, color .15s', background: tab === t ? 'rgba(56,142,255,0.2)' : 'transparent', color: tab === t ? '#5fa0ff' : '#5b6678' }}
          >
            {t === 'today' ? 'Today' : '5-Day'}
          </button>
        ))}
      </div>

      {tab === 'today' ? (
        <>
          {/* Hourly forecast */}
          {data.hourly.length > 0 && (
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 16, paddingBottom: 4 }}>
              {data.hourly.map((h, i) => (
                <div key={i} style={{ minWidth: 60, background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: '10px 8px', textAlign: 'center', flexShrink: 0 }}>
                  <p style={{ fontSize: 11, color: '#5b6678', margin: '0 0 6px' }}>{h.time}</p>
                  <span style={{ width: 20, height: 20, display: 'inline-flex', marginBottom: 4 }}>{ic(weatherIcon(h.code, true), weatherColor(h.code))}</span>
                  <p className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: 0 }}>{h.temp}°</p>
                </div>
              ))}
            </div>
          )}

          {/* Metrics grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12, marginBottom: 16 }}>
            {metrics.map((w) => (
              <div key={w.label} style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 16, padding: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ display: 'flex', width: 16, height: 16 }}>{w.icon}</span>
                  <span style={{ fontSize: 12, color: '#8a97ab' }}>{w.label}</span>
                </div>
                <p className="tw-display" style={{ color: '#fff', fontSize: 19, fontWeight: 700, margin: 0 }}>{w.value}</p>
              </div>
            ))}
          </div>
        </>
      ) : (
        /* 5-day forecast */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
          {data.daily.map((d, i) => (
            <div key={i} style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: '12px 16px', display: 'flex', alignItems: 'center' }}>
              <span style={{ width: 40, color: '#aeb9c9', fontSize: 14, fontWeight: 600 }}>{d.day}</span>
              <span style={{ width: 24, height: 24, display: 'flex', margin: '0 12px' }}>{ic(weatherIcon(d.code, true), weatherColor(d.code))}</span>
              <span style={{ flex: 1, fontSize: 12, color: '#7c8799' }}>{WMO_CODES[d.code] || 'Unknown'}</span>
              <span className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700 }}>{d.high}°</span>
              <span style={{ color: '#5b6678', fontSize: 13, margin: '0 2px' }}>/</span>
              <span style={{ color: '#5b6678', fontSize: 13 }}>{d.low}°</span>
            </div>
          ))}
        </div>
      )}

      {/* Safety info */}
      {data.windSpeed > 30 && (
        <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 15, padding: 14, display: 'flex', gap: 12, marginBottom: 10 }}>
          <span style={{ width: 20, height: 20, display: 'flex', flexShrink: 0, marginTop: 1 }}>{ic(P.wind, '#f5b53f')}</span>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#f5b53f' }}>High Wind Advisory</span>
              <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(245,158,11,0.2)', color: '#f5b53f' }}>MED</span>
            </div>
            <p style={{ fontSize: 12, color: '#aeb9c9', margin: 0, lineHeight: 1.5 }}>Wind speed is {data.windSpeed} km/h. Exercise caution on exposed terrain.</p>
          </div>
        </div>
      )}

      {data.uvIndex >= 6 && (
        <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 15, padding: 14, display: 'flex', gap: 12, marginBottom: 10 }}>
          <span style={{ width: 20, height: 20, display: 'flex', flexShrink: 0, marginTop: 1 }}>{ic(P.sun, '#fca5a5')}</span>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#fca5a5' }}>UV Warning</span>
              <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(239,68,68,0.2)', color: '#fca5a5' }}>HIGH</span>
            </div>
            <p style={{ fontSize: 12, color: '#aeb9c9', margin: 0, lineHeight: 1.5 }}>UV index is {Math.round(data.uvIndex)}. Apply sunscreen and wear sun protection.</p>
          </div>
        </div>
      )}

      {data.rainProb >= 50 && (
        <div style={{ background: 'rgba(56,142,255,0.08)', border: '1px solid rgba(56,142,255,0.3)', borderRadius: 15, padding: 14, display: 'flex', gap: 12, marginBottom: 10 }}>
          <span style={{ width: 20, height: 20, display: 'flex', flexShrink: 0, marginTop: 1 }}>{ic(P.drop, '#5fa0ff')}</span>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#5fa0ff' }}>Rain Expected</span>
              <span style={{ marginLeft: 'auto', fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(56,142,255,0.2)', color: '#5fa0ff' }}>INFO</span>
            </div>
            <p style={{ fontSize: 12, color: '#aeb9c9', margin: 0, lineHeight: 1.5 }}>{data.rainProb}% chance of rain today. Carry rain gear.</p>
          </div>
        </div>
      )}
    </div>
  );
}
