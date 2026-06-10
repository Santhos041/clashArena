import { useState } from "react";
import "./AchievementsPanel.css";

const TIER_ORDER = { gold: 0, silver: 1, bronze: 2 };

export default function AchievementsPanel({ users, achievements, achDefs }) {
  const [focusUser, setFocusUser] = useState("all");

  const p1 = users[0];
  const p2 = users[1];

  const getUnlocked = (userId) =>
    new Set(achievements.filter(a => a.user_id === userId).map(a => a.achievement_id));

  const p1Unlocked = p1 ? getUnlocked(p1._id) : new Set();
  const p2Unlocked = p2 ? getUnlocked(p2._id) : new Set();

  const sortedDefs = [...achDefs].sort((a, b) => {
    const aP1 = p1Unlocked.has(a.id), aP2 = p2Unlocked.has(a.id);
    const bP1 = p1Unlocked.has(b.id), bP2 = p2Unlocked.has(b.id);
    const aUnlocked = aP1 || aP2;
    const bUnlocked = bP1 || bP2;
    if (aUnlocked !== bUnlocked) return aUnlocked ? -1 : 1;
    return (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9);
  });

  const p1Count = p1Unlocked.size;
  const p2Count = p2Unlocked.size;

  return (
    <div className="ach-panel">
      <div className="ach-header">
        <span className="ach-icon">🏆</span>
        <span className="ach-title">HALL OF GLORY</span>
        <div className="ach-scoreline">
          {p1 && <span className="ach-score-item p1-color">{p1.avatar} {p1Count}/{achDefs.length}</span>}
          <span className="ach-score-sep">·</span>
          {p2 && <span className="ach-score-item p2-color">{p2.avatar} {p2Count}/{achDefs.length}</span>}
        </div>
        <div className="ach-filters">
          {["all", p1?._id, p2?._id].filter(Boolean).map((id, i) => (
            <button
              key={id}
              className={`ach-filter ${focusUser === id ? "ach-filter--on" : ""}`}
              onClick={() => setFocusUser(id)}
            >
              {id === "all" ? "All" : i === 1 ? `${p1?.avatar} ${p1?.username}` : `${p2?.avatar} ${p2?.username}`}
            </button>
          ))}
        </div>
      </div>

      <div className="ach-grid">
        {sortedDefs.map(def => {
          const unlockedP1 = p1Unlocked.has(def.id);
          const unlockedP2 = p2Unlocked.has(def.id);
          const ach1 = achievements.find(a => a.user_id === p1?._id && a.achievement_id === def.id);
          const ach2 = achievements.find(a => a.user_id === p2?._id && a.achievement_id === def.id);

          const showP1 = focusUser === "all" || focusUser === p1?._id;
          const showP2 = focusUser === "all" || focusUser === p2?._id;

          const relevantUnlocked = (showP1 && unlockedP1) || (showP2 && unlockedP2);

          return (
            <div
              key={def.id}
              className={`ach-badge ach-badge--${def.tier} ${relevantUnlocked ? "ach-badge--unlocked" : "ach-badge--locked"}`}
              title={def.desc}
            >
              <div className="ach-badge-emoji">{relevantUnlocked ? def.emoji : "🔒"}</div>
              <div className="ach-badge-name">{def.title}</div>
              <div className="ach-badge-desc">{def.desc}</div>
              <div className="ach-badge-owners">
                {showP1 && (
                  <span className={`ach-owner-dot ${unlockedP1 ? "ach-owner-dot--p1" : "ach-owner-dot--none"}`} title={p1?.username}>
                    {unlockedP1 ? p1?.avatar : "·"}
                  </span>
                )}
                {showP2 && (
                  <span className={`ach-owner-dot ${unlockedP2 ? "ach-owner-dot--p2" : "ach-owner-dot--none"}`} title={p2?.username}>
                    {unlockedP2 ? p2?.avatar : "·"}
                  </span>
                )}
              </div>
              {relevantUnlocked && <div className={`ach-tier-glow ach-tier-glow--${def.tier}`} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}