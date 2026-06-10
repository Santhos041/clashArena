import { useState, useEffect, useCallback } from "react";
import Dashboard from "./components/Dashboard";
import "./styles/global.css";

const API = import.meta.env.VITE_API_URL || "http://18.209.108.193:5000";

export default function App() {
  const [users, setUsers] = useState([]);
  const [todos, setTodos] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [achDefs, setAchDefs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState(null);

  const fetchUsers      = useCallback(async () => { try { const r = await fetch(`${API}/api/users`);                   setUsers(await r.json());        } catch(e){} }, []);
  const fetchTodos      = useCallback(async () => { try { const r = await fetch(`${API}/api/todos`);                   setTodos(await r.json());        } catch(e){} }, []);
  const fetchChallenges = useCallback(async () => { try { const r = await fetch(`${API}/api/challenges`);              setChallenges(await r.json());   } catch(e){} }, []);
  const fetchAchievements = useCallback(async () => { try { const r = await fetch(`${API}/api/achievements`);          setAchievements(await r.json()); } catch(e){} }, []);
  const fetchAchDefs    = useCallback(async () => { try { const r = await fetch(`${API}/api/achievements/definitions`); setAchDefs(await r.json());      } catch(e){} }, []);

  const fetchAll = useCallback(async () => {
    await Promise.all([fetchUsers(), fetchTodos(), fetchChallenges(), fetchAchievements()]);
    setLoading(false);
  }, [fetchUsers, fetchTodos, fetchChallenges, fetchAchievements]);

  useEffect(() => {
    fetchAchDefs();
    fetchAll();
    const interval = setInterval(fetchAll, 5000);
    return () => clearInterval(interval);
  }, [fetchAll, fetchAchDefs]);

  const showFlash = (msg, type = "success") => {
    setFlash({ msg, type });
    setTimeout(() => setFlash(null), 3000);
  };

  const handleIncrement = async (userId, category) => {
    try {
      const res  = await fetch(`${API}/api/users/${userId}/increment`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ category }) });
      const data = await res.json();
      if (data.error) return showFlash(data.error, "error");
      const mult = data.multiplier > 1 ? ` (${data.multiplier}x streak!)` : "";
      showFlash(`+${data.points_awarded} pts${mult} ⚡`, "success");
      await fetchAll();
    } catch (e) { showFlash("Connection error", "error"); }
  };

  const handleCompleteTodo = async (todoId, userId) => {
    try {
      const res  = await fetch(`${API}/api/todos/${todoId}/complete`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ user_id: userId }) });
      const data = await res.json();
      if (data.error) return showFlash(data.error, "error");
      showFlash(`+${data.points_awarded} pts for task! 🎯`, "success");
      await fetchAll();
    } catch (e) { showFlash("Connection error", "error"); }
  };

  const handleAddTodo = async (title, createdBy) => {
    try {
      const res = await fetch(`${API}/api/todos`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, created_by: createdBy }) });
      if (res.ok) { showFlash("Quest added! 📝", "success"); await fetchTodos(); }
    } catch (e) { showFlash("Connection error", "error"); }
  };

  const handleCreateChallenge = async (payload) => {
    try {
      const res  = await fetch(`${API}/api/challenges`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (data.error) return showFlash(data.error, "error");
      showFlash("⚔️ Challenge issued! Awaiting response…", "success");
      await fetchChallenges();
    } catch (e) { showFlash("Connection error", "error"); }
  };

  const handleRespondChallenge = async (challengeId, action) => {
    try {
      const res  = await fetch(`${API}/api/challenges/${challengeId}/respond`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const data = await res.json();
      if (data.error) return showFlash(data.error, "error");
      showFlash(action === "accept" ? "✅ Challenge accepted! The clock starts NOW!" : "❌ Challenge declined.", action === "accept" ? "success" : "error");
      await fetchChallenges();
    } catch (e) { showFlash("Connection error", "error"); }
  };

  const handleResolveChallenge = async (challengeId) => {
    try {
      const res  = await fetch(`${API}/api/challenges/${challengeId}/resolve`, { method: "POST", headers: { "Content-Type": "application/json" } });
      const data = await res.json();
      if (data.error) return showFlash(data.error, "error");
      if (data.result === "tie") showFlash("🤝 It's a TIE! No points transferred.", "success");
      else {
        const winner = users.find(u => u._id === data.winner_id);
        showFlash(`🏆 ${winner?.username || "Someone"} wins the duel! +${data.wager} pts`, "success");
      }
      await fetchAll();
    } catch (e) { showFlash("Connection error", "error"); }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-orb" />
        <p>Initialising Battle Arena…</p>
      </div>
    );
  }

  return (
    <div className="app">
      {flash && <div className={`flash flash--${flash.type}`}>{flash.msg}</div>}
      <Dashboard
        users={users}
        todos={todos}
        challenges={challenges}
        achievements={achievements}
        achDefs={achDefs}
        onIncrement={handleIncrement}
        onCompleteTodo={handleCompleteTodo}
        onAddTodo={handleAddTodo}
        onCreateChallenge={handleCreateChallenge}
        onRespondChallenge={handleRespondChallenge}
        onResolveChallenge={handleResolveChallenge}
      />
    </div>
  );
}