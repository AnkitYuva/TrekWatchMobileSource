/** Tappable back-navigation row used at the top of every sub-screen. */
export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div
      className="m-tap"
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        color: '#8a97ab',
        fontSize: 14,
        cursor: 'pointer',
        marginBottom: 14,
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8a97ab" strokeWidth={2.4}>
        <path d="m15 18-6-6 6-6" />
      </svg>{' '}
      {label}
    </div>
  );
}
