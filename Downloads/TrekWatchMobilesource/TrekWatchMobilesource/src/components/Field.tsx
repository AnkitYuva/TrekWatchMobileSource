import type { CSSProperties } from 'react';

/**
 * Labelled text field used on the Register and Trek-creation forms. Values are
 * pre-filled mockup data; `defaultValue` keeps them editable without wiring
 * controlled state (this is a design prototype, not a live form).
 */
export function Field({
  label,
  value,
  type = 'text',
  wrapperStyle,
}: {
  label: string;
  value: string;
  type?: string;
  wrapperStyle?: CSSProperties;
}) {
  return (
    <div style={wrapperStyle}>
      <label
        style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#9fb0c6', marginBottom: 7 }}
      >
        {label}
      </label>
      <input
        type={type}
        defaultValue={value}
        style={{
          width: '100%',
          background: '#0f1620',
          border: '1px solid #223047',
          borderRadius: 13,
          padding: 14,
          color: '#e7edf6',
          fontSize: 14,
          outline: 'none',
        }}
      />
    </div>
  );
}
