import { useState } from "react";
import LeaderBanner from "./LeaderBanner";
import PlayerCard from "./PlayerCard";
import TodoPanel from "./TodoPanel";
import ChallengePanel from "./ChallengePanel";
import AchievementsPanel from "./AchievementsPanel";
import "./Dashboard.css";

export default function Dashboard({ users, todos, challenges, achievements, achDefs,
  onIncrement, onCompleteTodo, onAddTodo,
  onCreateChallenge, onRespondChallenge, onResolveChallenge }) {

  const p1 = users[0];
  const p2 = users[1];

  if (!p1 || !p2) return <div className="no-users">⚠️ No users found. Make sure the backend is running.</div>;

  const leader = p1.total_points >= p2.total_points ? p1 : p2;
  const gap    = Math.abs(p1.total_points - p2.total_points);

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-logo">
          <span className="logo-icon">⚔️</span>
          <span className="logo-text">STUDY DUEL</span>
        </div>
        <div className="header-sub">Grind harder. Level up. Dominate.</div>
      </header>

      <LeaderBanner p1={p1} p2={p2} leader={leader} gap={gap} />

      <div className="players-grid">
        <PlayerCard user={p1} other={p2} playerIdx={0} onIncrement={onIncrement} />
        <div className="vs-divider">
          <div className="vs-line" />
          <span className="vs-badge">VS</span>
          <div className="vs-line" />
        </div>
        <PlayerCard user={p2} other={p1} playerIdx={1} onIncrement={onIncrement} />
      </div>

      <ChallengePanel
        users={users}
        challenges={challenges}
        onCreate={onCreateChallenge}
        onRespond={onRespondChallenge}
        onResolve={onResolveChallenge}
      />

      

      <TodoPanel
        todos={todos}
        users={users}
        onComplete={onCompleteTodo}
        onAdd={onAddTodo}
      />
      <AchievementsPanel
        users={users}
        achievements={achievements}
        achDefs={achDefs}
      />

      <footer className="dashboard-footer">
        <span>⚡ Auto-refreshes every 5s · Keep grinding!</span>
      </footer>
    </div>
  );
}