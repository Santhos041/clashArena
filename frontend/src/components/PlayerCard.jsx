import { getDSATitle, getSQLTitle, getLevel, getLevelProgress, getStreakEmoji, getMultiplierLabel, isUnderdog } from "../utils/gamification";
import "./PlayerCard.css";

export default function PlayerCard({ user, other, playerIdx, onIncrement, onFocus }) {
  const cls = playerIdx === 0 ? "p1" : "p2";

  const dsaLvl = getLevel(user.dsa_count);
  const sqlLvl = getLevel(user.sql_count);
  const dsaTitle = getDSATitle(user.dsa_count);
  const sqlTitle = getSQLTitle(user.sql_count);
  const dsaProg = getLevelProgress(user.dsa_count);
  const sqlProg = getLevelProgress(user.sql_count);
  const streakMult = getMultiplierLabel(user.streak_days);
  const streakEmoji = getStreakEmoji(user.streak_days);
  const underdog = isUnderdog(user, other);

  return (
    <div className={`player-card player-card--${cls}`} onClick={onFocus}>
      {/* Header */}
      <div className="pc-header">
        <div className="pc-avatar-wrap">
          <span className="pc-avatar">{user.avatar}</span>
          {underdog && <span className="pc-underdog-badge" title="Underdog Bonus: +2 pts/increment">🔺</span>}
        </div>
        <div className="pc-identity">
          <div className="pc-username">{user.username}</div>
          <div className="pc-streak">
            <span className="streak-fire">{streakEmoji}</span>
            <span className="streak-days">{user.streak_days}d streak</span>
            <span className={`streak-mult streak-mult--${cls}`}>{streakMult}</span>
          </div>
        </div>
        <div className="pc-total-pts">
          <div className={`pc-pts-number pc-pts--${cls}`}>{user.total_points}</div>
          <div className="pc-pts-label">POINTS</div>
        </div>
      </div>

      {/* Divider */}
      <div className={`pc-divider pc-divider--${cls}`} />

      {/* DSA Increment Card */}
      <div className={`inc-card inc-card--${cls}`}>
        <div className="inc-meta">
          <div className="inc-category">DSA</div>
          <div className="inc-count">{user.dsa_count}</div>
          <div className="inc-title-wrap">
            <span className={`inc-level-badge inc-level--${cls}`}>LVL {dsaLvl}</span>
            <span className="inc-skill-title">{dsaTitle}</span>
          </div>
          <div className="inc-progress-bar">
            <div className={`inc-progress-fill inc-progress--${cls}`} style={{ width: `${dsaProg}%` }} />
          </div>
          <div className="inc-progress-label">{user.dsa_count % 10}/10 to next level</div>
        </div>
        <button
          className={`inc-btn inc-btn--${cls}`}
          onClick={(e) => { e.stopPropagation(); onIncrement(user._id, "dsa"); }}
          title="Increment DSA count"
        >
          <span className="inc-btn-plus">+</span>
        </button>
      </div>

      {/* SQL Increment Card */}
      <div className={`inc-card inc-card--${cls}`}>
        <div className="inc-meta">
          <div className="inc-category">SQL</div>
          <div className="inc-count">{user.sql_count}</div>
          <div className="inc-title-wrap">
            <span className={`inc-level-badge inc-level--${cls}`}>LVL {sqlLvl}</span>
            <span className="inc-skill-title">{sqlTitle}</span>
          </div>
          <div className="inc-progress-bar">
            <div className={`inc-progress-fill inc-progress--${cls}`} style={{ width: `${sqlProg}%` }} />
          </div>
          <div className="inc-progress-label">{user.sql_count % 10}/10 to next level</div>
        </div>
        <button
          className={`inc-btn inc-btn--${cls}`}
          onClick={(e) => { e.stopPropagation(); onIncrement(user._id, "sql"); }}
          title="Increment SQL count"
        >
          <span className="inc-btn-plus">+</span>
        </button>
      </div>

      {/* Underdog bonus notice */}
      {underdog && (
        <div className="underdog-notice">
          <span>🔺</span>
          <span>Underdog Bonus active — +2 pts per action!</span>
        </div>
      )}
    </div>
  );
}