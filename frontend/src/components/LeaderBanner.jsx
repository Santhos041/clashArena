import { useEffect, useRef, useState } from "react";
import "./LeaderBanner.css";

function useMilestone(points, color) {
  const [pop, setPop] = useState(null);
  const prevRef = useRef(points);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = points;
    if (points === 0) return;

    const prevMilestone = Math.floor(prev / 10);
    const currMilestone = Math.floor(points / 10);
    if (currMilestone > prevMilestone && points > 0) {
      setPop({ value: points, color });
      const t = setTimeout(() => setPop(null), 3200);
      return () => clearTimeout(t);
    }
  }, [points, color]);

  return pop;
}

export default function LeaderBanner({ p1, p2, leader, gap }) {
  const tied = p1.total_points === p2.total_points;

  const pop1 = useMilestone(p1.total_points, "p1");
  const pop2 = useMilestone(p2.total_points, "p2");

  return (
    <div className="leader-banner">
      {/* Milestone pop overlays */}
      {pop1 && <MilestonePop pts={pop1.value} color="p1" avatar={p1.avatar} username={p1.username} side="left" />}
      {pop2 && <MilestonePop pts={pop2.value} color="p2" avatar={p2.avatar} username={p2.username} side="right" />}

      <div className="banner-inner">
        {/* Leader strip */}
        <div className="banner-top-row">
          {tied ? (
            <div className="banner-tied">
              <span className="tie-icon">⚖️</span>
              <span className="banner-title">PERFECTLY TIED</span>
              <span className="tie-icon">⚖️</span>
            </div>
          ) : (
            <div className="banner-leader-row">
              <span className="banner-leading-label">LEADING</span>
              <span className="banner-avatar">{leader.avatar}</span>
              <span className="banner-crown">👑</span>
              <span className="banner-leader-name">{leader.username}</span>
              <span className="banner-gap-pill">+{gap} pts ahead</span>
            </div>
          )}
        </div>

        {/* BIG Scoreboard */}
        <div className="scoreboard">
          <div className="sb-player sb-player--p1">
            <div className="sb-avatar">{p1.avatar}</div>
            <div className="sb-name">{p1.username}</div>
            <div className="sb-pts sb-pts--p1">{p1.total_points}</div>
            <div className="sb-label">POINTS</div>
          </div>

          <div className="sb-center">
            <div className="sb-colon">:</div>
            <div className="sb-vs">VS</div>
          </div>

          <div className="sb-player sb-player--p2">
            <div className="sb-avatar">{p2.avatar}</div>
            <div className="sb-name">{p2.username}</div>
            <div className="sb-pts sb-pts--p2">{p2.total_points}</div>
            <div className="sb-label">POINTS</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MilestonePop({ pts, color, avatar, username, side }) {
  return (
    <div className={`milestone-pop milestone-pop--${side} milestone-pop--${color}`}>
      <div className="mp-fireworks">
        {["🎆","✨","⚡","🌟","💥"].map((e, i) => (
          <span key={i} className={`mp-spark mp-spark--${i}`}>{e}</span>
        ))}
      </div>
      <div className="mp-avatar">{avatar}</div>
      <div className="mp-pts">{pts}</div>
      <div className="mp-label">POINTS!</div>
      <div className="mp-name">{username} hits a milestone!</div>
      <div className="mp-sixer">S I X E R 🏏</div>
    </div>
  );
}