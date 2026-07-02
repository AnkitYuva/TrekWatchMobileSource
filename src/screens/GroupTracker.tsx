import { useEffect, useState } from 'react';
import { useApp } from '../state';
import { API, auth as authStore } from '../api';
import { INDIAN_TREKS } from '../treks';

interface BackendGroup {
  id: string;
  name: string;
  inviteCode: string;
  trekId?: string | null;
  active: boolean;
  trek?: { id: string; slug: string; name: string } | null;
  members?: { userId: string; role: string }[];
}

interface BackendMember {
  id: string;
  groupId: string;
  userId: string;
  role: string;
  joinedAt: string;
  user: {
    id: string;
    email: string;
    profile?: { name?: string; initials?: string; avatarUrl?: string | null } | null;
  };
}

type View = 'list' | 'create' | 'join' | 'detail';

const TINTS = [
  'linear-gradient(135deg,#e8702a,#c25316)',
  'linear-gradient(135deg,#388eff,#1f63d6)',
  'linear-gradient(135deg,#22c55e,#15803d)',
  'linear-gradient(135deg,#a855f7,#7e22ce)',
  'linear-gradient(135deg,#f59e0b,#b45309)',
];

function nameInitials(name: string) {
  return name.split(/\s+/).filter(Boolean).map((p) => p[0]).join('').toUpperCase().slice(0, 2) || '??';
}

export function GroupTracker() {
  const { go, showToast } = useApp();
  const [view, setView] = useState<View>('list');
  const [groups, setGroups] = useState<BackendGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedGroup, setSelectedGroup] = useState<BackendGroup | null>(null);
  const [members, setMembers] = useState<BackendMember[]>([]);
  const [memLoading, setMemLoading] = useState(false);
  const [chat, setChat] = useState<any[]>([]);
  const [chatBody, setChatBody] = useState('');
  const [sending, setSending] = useState(false);

  const [createName, setCreateName] = useState('');
  const [createTrekId, setCreateTrekId] = useState<string>('');
  const [joinCode, setJoinCode] = useState('');
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadGroups = async () => {
    if (!authStore.access) {
      setLoading(false);
      setError('Sign in to manage trek groups');
      return;
    }
    setLoading(true);
    try {
      const list = await API.myGroups();
      setGroups(list);
      setError(null);
    } catch (e) {
      setError((e as Error).message || 'Could not load groups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadGroups(); }, []);

  const openDetail = async (g: BackendGroup) => {
    setSelectedGroup(g);
    setView('detail');
    setMemLoading(true);
    try {
      const [m, c] = await Promise.all([
        API.groupMembers(g.id),
        API.groupChatHistory(g.id).catch(() => [] as any[]),
      ]);
      setMembers(m);
      setChat(c.slice().reverse());
    } catch (e) {
      showToast((e as Error).message || 'Could not load members');
    } finally {
      setMemLoading(false);
    }
  };

  const submitCreate = async () => {
    setFormError(null);
    if (!createName.trim()) { setFormError('Group name is required'); return; }
    setFormBusy(true);
    try {
      const g = await API.createGroup({ name: createName.trim(), trekId: createTrekId || undefined });
      showToast(`Group created — code ${g.inviteCode}`);
      setCreateName(''); setCreateTrekId('');
      await loadGroups();
      setView('list');
    } catch (e) {
      setFormError((e as Error).message || 'Could not create group');
    } finally {
      setFormBusy(false);
    }
  };

  const submitJoin = async () => {
    setFormError(null);
    const code = joinCode.trim().toUpperCase();
    if (!/^[0-9A-F]{8}$/.test(code)) { setFormError('Invite code is 8 letters/digits'); return; }
    setFormBusy(true);
    try {
      const g = await API.joinGroup({ inviteCode: code });
      showToast(`Joined ${g.name}`);
      setJoinCode('');
      await loadGroups();
      setView('list');
    } catch (e) {
      setFormError((e as Error).message || 'Could not join — bad code?');
    } finally {
      setFormBusy(false);
    }
  };

  const copyInviteCode = (code: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(() => showToast(`Copied ${code}`)).catch(() => showToast(code));
    } else {
      showToast(`Invite code: ${code}`);
    }
  };

  const leaveCurrentGroup = async () => {
    if (!selectedGroup) return;
    setFormBusy(true);
    try {
      await API.leaveGroup(selectedGroup.id);
      showToast('Left group');
      setSelectedGroup(null);
      setMembers([]);
      setChat([]);
      await loadGroups();
      setView('list');
    } catch (e) {
      showToast((e as Error).message || 'Could not leave');
    } finally {
      setFormBusy(false);
    }
  };

  const sendChat = async () => {
    if (!selectedGroup || !chatBody.trim()) return;
    setSending(true);
    try {
      const msg = await API.groupChatSend(selectedGroup.id, chatBody.trim());
      setChat((prev) => [...prev, msg]);
      setChatBody('');
    } catch (e) {
      showToast('Could not send');
    } finally {
      setSending(false);
    }
  };

  const header = (
    <>
      <button onClick={() => go('home')} style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="m15 18-6-6 6-6" /></svg>
        Home
      </button>
      <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 4px' }}>Group Tracker</h1>
      <p style={{ color: '#7c8799', fontSize: 13, margin: '0 0 18px' }}>
        Trek with friends — share invite codes, see who's in the group, chat in real time.
      </p>
    </>
  );

  if (view === 'list') {
    return (
      <div className="m-screen" style={{ padding: '6px 20px 100px', position: 'relative' }}>
        <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(34,197,94,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div style={{ position: 'relative' }}>
          {header}

          {loading && <p style={{ color: '#5b6678', fontSize: 13, padding: 14, textAlign: 'center' }}>Loading…</p>}
          {error && <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 12, padding: 13, color: '#fca5a5', fontSize: 13, marginBottom: 14 }}>{error}</div>}

          {!loading && !error && groups.length === 0 && (
            <div style={{ background: 'linear-gradient(135deg,rgba(34,197,94,0.08),rgba(74,222,128,0.04))', border: '1px dashed rgba(74,222,128,0.35)', borderRadius: 16, padding: 22, marginBottom: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 36, marginBottom: 6 }}>👥</div>
              <p className="tw-display" style={{ color: '#fff', fontSize: 16, fontWeight: 700, margin: '0 0 4px' }}>No groups yet</p>
              <p style={{ color: '#8a97ab', fontSize: 13, margin: '0 0 14px', lineHeight: 1.5 }}>
                Create a group to share an invite code, or join a friend's trek group.
              </p>
            </div>
          )}

          {groups.length > 0 && (
            <div style={{ marginBottom: 18 }}>
              <p style={{ color: '#7c8799', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', margin: '0 0 10px', textTransform: 'uppercase' }}>Your groups</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {groups.map((g, idx) => (
                  <button
                    key={g.id}
                    className="m-tap"
                    onClick={() => openDetail(g)}
                    style={{ width: '100%', background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 14, padding: 14, cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12 }}
                  >
                    <div style={{ width: 42, height: 42, borderRadius: 12, background: TINTS[idx % TINTS.length], display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 15, flexShrink: 0 }}>
                      {nameInitials(g.name)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: 0 }}>{g.name}</p>
                      <p style={{ color: '#8a97ab', fontSize: 12, margin: '2px 0 0' }}>
                        {g.trek?.name ? `Trek: ${g.trek.name}` : 'No trek selected'} · code {g.inviteCode}
                      </p>
                    </div>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3a4d62" strokeWidth={2.5}><path d="m9 18 6-6-6-6" /></svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              onClick={() => { setView('create'); setFormError(null); }}
              style={{ width: '100%', background: 'linear-gradient(135deg,#22c55e,#15803d)', color: '#fff', border: 'none', borderRadius: 14, padding: 14, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
              Create a new group
            </button>
            <button
              onClick={() => { setView('join'); setFormError(null); }}
              style={{ width: '100%', background: 'rgba(56,142,255,0.08)', color: '#7fb4ff', border: '1px solid rgba(56,142,255,0.3)', borderRadius: 14, padding: 14, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><polyline points="16 11 18 13 22 9" /><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>
              Join with invite code
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'create') {
    return (
      <div className="m-screen" style={{ padding: '6px 20px 100px', position: 'relative' }}>
        <button onClick={() => setView('list')} style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="m15 18-6-6 6-6" /></svg>
          Groups
        </button>
        <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 18px' }}>Create a group</h1>

        <div style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 16, padding: 18 }}>
          <label style={labelStyle}>Group name</label>
          <input
            type="text"
            value={createName}
            onChange={(e) => setCreateName(e.target.value)}
            placeholder="e.g. Hampta Hikers '26"
            style={inputStyle}
          />

          <label style={{ ...labelStyle, marginTop: 14 }}>Trek (optional)</label>
          <select
            value={createTrekId}
            onChange={(e) => setCreateTrekId(e.target.value)}
            style={{ ...inputStyle, appearance: 'none' }}
          >
            <option value="" style={{ background: '#0d131d' }}>— none —</option>
            {INDIAN_TREKS.map((t) => (
              <option key={t.id} value={t.id} style={{ background: '#0d131d' }}>
                {t.name} ({t.state})
              </option>
            ))}
          </select>
          <p style={{ color: '#5b6678', fontSize: 11, margin: '4px 0 0' }}>
            Pick a trek so members know what you're planning. You can change this later.
          </p>

          {formError && <p style={{ color: '#fca5a5', fontSize: 12, margin: '12px 0 0' }}>{formError}</p>}

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button onClick={() => setView('list')} disabled={formBusy} style={{ flex: 1, background: 'transparent', border: '1px solid #2a3a4f', color: '#aeb9c9', borderRadius: 12, padding: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
            <button onClick={submitCreate} disabled={formBusy} style={{ flex: 1, background: formBusy ? 'rgba(34,197,94,0.4)' : 'linear-gradient(135deg,#22c55e,#15803d)', color: '#fff', border: 'none', borderRadius: 12, padding: 12, fontSize: 14, fontWeight: 700, cursor: formBusy ? 'default' : 'pointer', fontFamily: 'inherit' }}>
              {formBusy ? 'Creating…' : 'Create group'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'join') {
    return (
      <div className="m-screen" style={{ padding: '6px 20px 100px', position: 'relative' }}>
        <button onClick={() => setView('list')} style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="m15 18-6-6 6-6" /></svg>
          Groups
        </button>
        <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 18px' }}>Join with invite code</h1>

        <div style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 16, padding: 18 }}>
          <label style={labelStyle}>Invite code</label>
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="e.g. 7589AB4A"
            maxLength={8}
            style={{ ...inputStyle, fontSize: 22, fontWeight: 800, letterSpacing: '0.3em', textAlign: 'center', fontFamily: 'monospace' }}
          />
          <p style={{ color: '#5b6678', fontSize: 11, margin: '6px 0 0' }}>
            8 letters/digits. Ask the group creator to share it.
          </p>

          {formError && <p style={{ color: '#fca5a5', fontSize: 12, margin: '12px 0 0' }}>{formError}</p>}

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button onClick={() => setView('list')} disabled={formBusy} style={{ flex: 1, background: 'transparent', border: '1px solid #2a3a4f', color: '#aeb9c9', borderRadius: 12, padding: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
            <button onClick={submitJoin} disabled={formBusy} style={{ flex: 1, background: formBusy ? 'rgba(56,142,255,0.4)' : 'linear-gradient(135deg,#388eff,#1f63d6)', color: '#fff', border: 'none', borderRadius: 12, padding: 12, fontSize: 14, fontWeight: 700, cursor: formBusy ? 'default' : 'pointer', fontFamily: 'inherit' }}>
              {formBusy ? 'Joining…' : 'Join group'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const g = selectedGroup!;
  return (
    <div className="m-screen" style={{ padding: '6px 20px 100px', position: 'relative' }}>
      <button onClick={() => { setView('list'); setSelectedGroup(null); }} style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="m15 18-6-6 6-6" /></svg>
        Groups
      </button>

      <h1 className="tw-display" style={{ color: '#fff', fontSize: 22, fontWeight: 700, margin: '0 0 4px' }}>{g.name}</h1>
      <p style={{ color: '#7c8799', fontSize: 13, margin: '0 0 16px' }}>
        {g.trek?.name ? `Trek: ${g.trek.name}` : 'No trek selected'}
      </p>

      <button
        onClick={() => copyInviteCode(g.inviteCode)}
        className="m-tap"
        style={{ width: '100%', background: 'linear-gradient(135deg,rgba(74,222,128,0.1),rgba(34,197,94,0.04))', border: '1px solid rgba(74,222,128,0.3)', borderRadius: 14, padding: 14, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}
      >
        <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(74,222,128,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth={2}><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
        </div>
        <div style={{ flex: 1, textAlign: 'left' }}>
          <p style={{ color: '#7c8799', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', margin: 0, textTransform: 'uppercase' }}>Invite code · tap to copy</p>
          <p className="tw-display" style={{ color: '#4ade80', fontSize: 22, fontWeight: 800, margin: '4px 0 0', letterSpacing: '0.15em', fontFamily: 'monospace' }}>
            {g.inviteCode}
          </p>
        </div>
      </button>

      <p style={{ color: '#7c8799', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', margin: '0 0 10px', textTransform: 'uppercase' }}>
        Members ({members.length})
      </p>

      {memLoading && <p style={{ color: '#5b6678', fontSize: 13, padding: 14, textAlign: 'center' }}>Loading…</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
        {members.map((m, idx) => {
          const profileName = m.user.profile?.name ?? m.user.email.split('@')[0];
          const initials = m.user.profile?.initials ?? nameInitials(profileName);
          return (
            <div key={m.id} style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 14, padding: 13, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 42, height: 42, borderRadius: '50%', background: TINTS[idx % TINTS.length], display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                {initials}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ color: '#fff', fontSize: 14, fontWeight: 600 }}>{profileName}</span>
                  {m.role === 'leader' && (
                    <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: 'rgba(245,158,11,0.18)', color: '#fbbf24', letterSpacing: '0.04em' }}>LEADER</span>
                  )}
                </div>
                <p style={{ color: '#7c8799', fontSize: 11, margin: '2px 0 0' }}>
                  Joined {new Date(m.joinedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <p style={{ color: '#7c8799', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', margin: '0 0 10px', textTransform: 'uppercase' }}>
        Group chat
      </p>
      <div style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 14, padding: 12, marginBottom: 18 }}>
        <div style={{ maxHeight: 220, overflowY: 'auto', marginBottom: 10, paddingRight: 4 }}>
          {chat.length === 0 ? (
            <p style={{ color: '#5b6678', fontSize: 12, textAlign: 'center', padding: 14 }}>No messages yet.</p>
          ) : (
            chat.map((m: any) => (
              <div key={m.id} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'rgba(56,142,255,0.18)', color: '#7fb4ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 10, flexShrink: 0 }}>
                  {m.user?.profile?.initials ?? '??'}
                </div>
                <div style={{ flex: 1, background: '#10202f', borderRadius: 10, padding: '8px 10px' }}>
                  <p style={{ color: '#aeb9c9', fontSize: 10, fontWeight: 700, margin: 0 }}>
                    {m.user?.profile?.name ?? 'Member'} · {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <p style={{ color: '#fff', fontSize: 13, margin: '2px 0 0', lineHeight: 1.4 }}>{m.body}</p>
                </div>
              </div>
            ))
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            value={chatBody}
            onChange={(e) => setChatBody(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendChat()}
            placeholder="Message the group…"
            style={{ flex: 1, background: '#0a0e14', border: '1px solid #1a2533', borderRadius: 10, padding: '10px 12px', fontSize: 13, color: '#fff', outline: 'none', fontFamily: 'inherit' }}
          />
          <button
            onClick={sendChat}
            disabled={sending || !chatBody.trim()}
            style={{ background: sending || !chatBody.trim() ? '#1a2533' : 'linear-gradient(135deg,#388eff,#1f63d6)', color: '#fff', border: 'none', borderRadius: 10, padding: '0 16px', fontSize: 13, fontWeight: 700, cursor: sending || !chatBody.trim() ? 'default' : 'pointer', fontFamily: 'inherit' }}
          >
            Send
          </button>
        </div>
      </div>

      <button
        onClick={leaveCurrentGroup}
        disabled={formBusy}
        style={{ width: '100%', background: 'transparent', border: '1px dashed rgba(239,68,68,0.35)', color: '#fca5a5', borderRadius: 12, padding: 12, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}
      >
        {formBusy ? 'Leaving…' : 'Leave group'}
      </button>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  color: '#7fb4ff',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  margin: '0 0 6px',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: 'rgba(56,142,255,0.06)',
  border: '1px solid rgba(56,142,255,0.18)',
  borderRadius: 12,
  padding: '12px 14px',
  fontSize: 14,
  color: '#fff',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};
