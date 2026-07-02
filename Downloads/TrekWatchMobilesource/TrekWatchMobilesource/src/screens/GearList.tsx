import { useState } from 'react';
import { BackLink } from '../components/BackLink';
import { GEAR_CATEGORIES } from '../data';
import { useApp } from '../state';

/** Interactive packing checklist with categories and progress tracking. */
export function GearList() {
  const { go, gearChecked, toggleGear } = useApp();
  const [expandedCat, setExpandedCat] = useState<string | null>('Clothing');

  const allItems = GEAR_CATEGORIES.flatMap((c) => c.items);
  const checkedCount = allItems.filter((item) => gearChecked[item]).length;
  const pct = Math.round((checkedCount / allItems.length) * 100);

  const progressColor =
    pct === 100 ? '#22c55e' : pct >= 60 ? '#f59e0b' : '#388eff';

  return (
    <div className="m-screen" style={{ padding: '6px 20px 20px', position: 'relative' }}>
      {/* Background */}
      <div style={{ position: 'absolute', top: -20, right: -40, width: 180, height: 180, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,142,255,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <svg viewBox="0 0 390 700" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.05, pointerEvents: 'none' }}>
        <g fill="none" stroke="#5fa0ff" strokeWidth="0.8">
          <path d="M-20 220 Q100 190 200 230 T420 210" />
          <path d="M-20 460 Q80 430 180 470 T420 450" />
        </g>
      </svg>

      <div style={{ position: 'relative' }}>
      <BackLink label="Home" onClick={() => go('home')} />
      <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 4px' }}>
        Gear Checklist
      </h1>
      <p style={{ color: '#7c8799', fontSize: 13, margin: '0 0 16px' }}>Roopkund Trek · 18 Sep 2026</p>

      {/* Progress */}
      <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 18, padding: 18, marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <span className="tw-display" style={{ color: '#fff', fontSize: 15, fontWeight: 700 }}>Pack Progress</span>
          <span className="tw-display" style={{ color: progressColor, fontSize: 19, fontWeight: 800 }}>
            {checkedCount}<span style={{ color: '#5b6678', fontSize: 13, fontWeight: 600 }}>/{allItems.length}</span>
          </span>
        </div>
        <div style={{ height: 10, background: '#16202e', borderRadius: 999, overflow: 'hidden' }}>
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: `linear-gradient(90deg, ${progressColor}, ${progressColor}aa)`,
              borderRadius: 999,
              transition: 'width 0.4s cubic-bezier(0.16,1,0.3,1)',
            }}
          />
        </div>
        <p style={{ color: '#6b7689', fontSize: 11, margin: '8px 0 0' }}>
          {pct === 100 ? "✅ Fully packed — you're ready!" : `${pct}% packed · ${allItems.length - checkedCount} items remaining`}
        </p>
      </div>

      {/* Categories */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {GEAR_CATEGORIES.map((cat) => {
          const catChecked = cat.items.filter((i) => gearChecked[i]).length;
          const isExpanded = expandedCat === cat.title;
          return (
            <div key={cat.title} style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 16, overflow: 'hidden' }}>
              <button
                className="m-tap"
                onClick={() => setExpandedCat(isExpanded ? null : cat.title)}
                style={{
                  width: '100%',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '14px 16px',
                }}
              >
                <span style={{ fontSize: 22 }}>{cat.icon}</span>
                <span style={{ flex: 1, color: '#dbe6f5', fontSize: 14, fontWeight: 600, textAlign: 'left' }}>{cat.title}</span>
                <span style={{ fontSize: 11, color: catChecked === cat.items.length ? '#4ade80' : '#7c8799', fontWeight: 600 }}>
                  {catChecked}/{cat.items.length}
                </span>
                <svg
                  width="16" height="16" viewBox="0 0 24 24" fill="none"
                  stroke="#5b6678" strokeWidth={2.5}
                  style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
              {isExpanded && (
                <div style={{ borderTop: '1px solid #141d29', padding: '4px 0 8px' }}>
                  {cat.items.map((item) => {
                    const checked = !!gearChecked[item];
                    return (
                      <button
                        key={item}
                        className="m-tap"
                        onClick={() => toggleGear(item)}
                        style={{
                          width: '100%',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 12,
                          padding: '10px 16px',
                          transition: 'background 0.15s',
                        }}
                      >
                        <span
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 7,
                            border: checked ? 'none' : '2px solid #2a3645',
                            background: checked ? '#388eff' : 'transparent',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            animation: checked ? 'mCheckPop 0.25s ease' : 'none',
                            transition: 'background 0.15s, border 0.15s',
                          }}
                        >
                          {checked && (
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3}>
                              <path d="M20 6 9 17l-5-5" />
                            </svg>
                          )}
                        </span>
                        <span
                          style={{
                            color: checked ? '#5b6678' : '#cdd8e8',
                            fontSize: 13,
                            textDecoration: checked ? 'line-through' : 'none',
                            transition: 'color 0.2s',
                            textAlign: 'left',
                          }}
                        >
                          {item}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
}
