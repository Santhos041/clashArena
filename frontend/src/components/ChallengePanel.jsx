import { useState, useEffect } from "react";
import "./ChallengePanel.css";

function useCountdown(expiresAt) {
  const [remaining, setRemaining] = useState(null);
  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => {
      const diff = new Date(expiresAt) - Date.now();
      setRemaining(diff > 0 ? diff : 0);
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [expiresAt]);
  return remaining;
}

function formatCountdown(ms) {
  if (ms === null) return "--:--:--";
  if (ms <= 0) return "EXPIRED";
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;
}

export default function ChallengePanel({ users, challenges, onCreate, onRespond, onResolve }) {
  const [tab, setTab] = useState("active"); // active | history | new
  const [form, setForm] = useState({
    challenger_id: users[0]?._id || "",
    opponent_id:   users[1]?._id || "",
    category: "dsa",
    wager: 10,
    duration_hrs: 24,
    description: "",
  });

  const active    = challenges.filter(c => c.status === "active" || c.status === "pending");
  const history   = challenges.filter(c => c.status === "completed" || c.status === "declined");

  const handleSubmit = () => {
    if (!form.description.trim()) return;
    onCreate({ ...form, wager: Number(form.wager), duration_hrs: Number(form.duration_hrs) });
    setForm(f => ({ ...f, description: "" }));
    setTab("active");
  };

  return (
    <div className="challenge-panel">
      <div className="cp-header">
        <span className="cp-icon">⚔️</span>
        <span className="cp-title">DUEL ARENA</span>
        {active.length > 0 && <span className="cp-active-badge">{active.length} live</span>}
        <div className="cp-tabs">
          {["active","history","new"].map(t => (
            <button key={t} className={`cp-tab ${tab===t?"cp-tab--on":""}`} onClick={() => setTab(t)}>
              {t === "new" ? "+ Issue Duel" : t === "active" ? "⚡ Live" : "📜 History"}
            </button>
          ))}
        </div>
      </div>

      {tab === "active" && (
        <div className="cp-list">
          {active.length === 0 && <div className="cp-empty">No active duels. Challenge your rival! 😤</div>}
          {active.map(c => (
            <ActiveCard key={c._id} challenge={c} users={users} onRespond={onRespond} onResolve={onResolve} />
          ))}
        </div>
      )}

      {tab === "history" && (
        <div className="cp-list">
          {history.length === 0 && <div className="cp-empty">No completed duels yet.</div>}
          {history.map(c => (
            <HistoryCard key={c._id} challenge={c} users={users} />
          ))}
        </div>
      )}

      {tab === "new" && (
        <div className="cp-form">
          <div className="cpf-row">
            <div className="cpf-field">
              <label>Challenger</label>
              <select value={form.challenger_id} onChange={e => setForm(f => ({ ...f, challenger_id: e.target.value, opponent_id: users.find(u => u._id !== e.target.value)?._id || "" }))}>
                {users.map(u => <option key={u._id} value={u._id}>{u.avatar} {u.username}</option>)}
              </select>
            </div>
            <div className="cpf-vs">VS</div>
            <div className="cpf-field">
              <label>Opponent</label>
              <select value={form.opponent_id} onChange={e => setForm(f => ({ ...f, opponent_id: e.target.value }))}>
                {users.filter(u => u._id !== form.challenger_id).map(u => <option key={u._id} value={u._id}>{u.avatar} {u.username}</option>)}
              </select>
            </div>
          </div>
          <div className="cpf-row">
            <div className="cpf-field">
              <label>Category</label>
              <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                <option value="dsa">DSA Problems</option>
                <option value="sql">SQL Queries</option>
                <option value="total">Total Points</option>
              </select>
            </div>
            <div className="cpf-field">
              <label>Wager (pts)</label>
              <input type="number" min="1" max="200" value={form.wager} onChange={e => setForm(f => ({ ...f, wager: e.target.value }))} />
            </div>
            <div className="cpf-field">
              <label>Duration (hrs)</label>
              <input type="number" min="1" max="168" value={form.duration_hrs} onChange={e => setForm(f => ({ ...f, duration_hrs: e.target.value }))} />
            </div>
          </div>
          <div className="cpf-field cpf-field--full">
            <label>Challenge Description / Trash Talk</label>
            <input
              type="text"
              placeholder="e.g. I'll solve more DSA problems than you today. Loser owes coffee."
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && handleSubmit()}
            />
          </div>
          <button className="cpf-submit" onClick={handleSubmit}>⚔️ Issue Challenge</button>
        </div>
      )}
    </div>
  );
}

function ActiveCard({ challenge, users, onRespond, onResolve }) {
  const remaining = useCountdown(challenge.expires_at);
  const isPending  = challenge.status === "pending";
  const isExpired  = remaining === 0;
  const urgent     = remaining !== null && remaining < 3600000 && remaining > 0;

  const challenger = users.find(u => u._id === challenge.challenger_id);
  const opponent   = users.find(u => u._id === challenge.opponent_id);

  // Live delta progress
  const cDelta = challenger ? Math.max(0, (challenge.category === "total"
    ? challenger.total_points : challenger[`${challenge.category}_count`] || 0) - challenge.challenger_start) : 0;
  const oDelta = opponent ? Math.max(0, (challenge.category === "total"
    ? opponent.total_points : opponent[`${challenge.category}_count`] || 0) - challenge.opponent_start) : 0;
  const maxDelta = Math.max(cDelta, oDelta, 1);

  return (
    <div className={`ac-card ${isPending ? "ac-card--pending" : ""} ${urgent ? "ac-card--urgent" : ""}`}>
      <div className="ac-top">
        <div className="ac-meta">
          <span className={`ac-status-dot ${isPending ? "dot-pending" : "dot-active"}`} />
          <span className="ac-status-label">{isPending ? "PENDING ACCEPTANCE" : isExpired ? "⏰ TIME'S UP" : "LIVE DUEL"}</span>
          <span className="ac-category-badge">{challenge.category.toUpperCase()}</span>
          <span className="ac-wager">🎰 {challenge.wager} pts</span>
        </div>
        {!isPending && (
          <div className={`ac-timer ${urgent ? "ac-timer--urgent" : ""}`}>
            {formatCountdown(remaining)}
          </div>
        )}
      </div>

      {challenge.description && (
        <div className="ac-desc">"{challenge.description}"</div>
      )}

      {!isPending && (
        <div className="ac-progress">
          <div className="acp-row">
            <span className="acp-name p1-color">{challenge.challenger_avatar} {challenge.challenger_name}</span>
            <span className="acp-delta">{cDelta}</span>
          </div>
          <div className="acp-bar">
            <div className="acp-fill acp-fill--p1" style={{ width: `${(cDelta/maxDelta)*100}%` }} />
          </div>
          <div className="acp-bar">
            <div className="acp-fill acp-fill--p2" style={{ width: `${(oDelta/maxDelta)*100}%` }} />
          </div>
          <div className="acp-row">
            <span className="acp-name p2-color">{challenge.opponent_avatar} {challenge.opponent_name}</span>
            <span className="acp-delta">{oDelta}</span>
          </div>
        </div>
      )}

      <div className="ac-actions">
        {isPending && (
          <>
            <button className="ac-btn ac-btn--accept" onClick={() => onRespond(challenge._id, "accept")}>✅ Accept</button>
            <button className="ac-btn ac-btn--decline" onClick={() => onRespond(challenge._id, "decline")}>❌ Decline</button>
          </>
        )}
        {!isPending && (isExpired || true) && (
          <button className="ac-btn ac-btn--resolve" onClick={() => onResolve(challenge._id)}>🏁 Declare Winner</button>
        )}
      </div>
    </div>
  );
}

function HistoryCard({ challenge, users }) {
  const isTie      = !challenge.winner_id;
  const winner     = users.find(u => u._id === challenge.winner_id);
  const isDeclined = challenge.status === "declined";

  return (
    <div className={`hc-card ${isDeclined ? "hc-card--declined" : isTie ? "hc-card--tie" : "hc-card--done"}`}>
      <div className="hc-left">
        <span className="hc-emoji">{isDeclined ? "❌" : isTie ? "🤝" : "🏆"}</span>
        <div>
          <div className="hc-desc">{challenge.description || `${challenge.category.toUpperCase()} Duel`}</div>
          <div className="hc-sub">
            {isDeclined
              ? `${challenge.opponent_name} declined`
              : isTie
              ? `Tied — no transfer`
              : `${winner?.username || challenge.winner_id === challenge.challenger_id ? challenge.challenger_name : challenge.opponent_name} won +${challenge.wager} pts`}
          </div>
        </div>
      </div>
      {!isDeclined && !isTie && (
        <div className="hc-score">
          <span className="hc-score-item">{challenge.challenger_name}: <b>{challenge.challenger_end ?? "–"}</b></span>
          <span className="hc-score-sep">vs</span>
          <span className="hc-score-item">{challenge.opponent_name}: <b>{challenge.opponent_end ?? "–"}</b></span>
        </div>
      )}
    </div>
  );
}