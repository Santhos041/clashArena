import { useState } from "react";
import "./TodoPanel.css";

export default function TodoPanel({ todos, users, onComplete, onAdd }) {
  const [newTitle, setNewTitle] = useState("");
  const [selectedUser, setSelectedUser] = useState(users[0]?._id || "");
  const [addingFor, setAddingFor] = useState(users[0]?._id || "");

  const fixedTodos = todos.filter((t) => t.category === "Fixed Daily" || t.is_fixed);
  const customTodos = todos.filter((t) => t.category === "Custom" && !t.is_fixed);

  const handleAdd = async () => {
    if (!newTitle.trim()) return;
    await onAdd(newTitle.trim(), addingFor);
    setNewTitle("");
  };

  const isCompletedByUser = (todo, userId) => {
    if (todo.completed_by_users && typeof todo.completed_by_users === "object") {
      return !!todo.completed_by_users[userId];
    }
    return false;
  };

  const isFullyCompleted = (todo) => {
    const completed = todo.completed_by_users || {};
    return users.every((u) => !!completed[u._id]);
  };

  return (
    <div className="todo-panel">
      <div className="todo-panel-header">
        <span className="todo-panel-icon">📋</span>
        <span className="todo-panel-title">SHARED QUEST BOARD</span>
        <span className="todo-count-badge">{todos.length} tasks</span>
      </div>

      {/* Fixed Daily Todos */}
      <div className="todo-section">
        <div className="todo-section-label">
          <span className="section-dot section-dot--fixed" />
          DAILY QUESTS
        </div>
        <div className="todo-list">
          {fixedTodos.map((todo) => (
            <TodoRow
              key={todo._id}
              todo={todo}
              users={users}
              onComplete={onComplete}
              isCompletedByUser={isCompletedByUser}
              isFullyCompleted={isFullyCompleted}
            />
          ))}
        </div>
      </div>

      {/* Custom Todos */}
      <div className="todo-section">
        <div className="todo-section-label">
          <span className="section-dot section-dot--custom" />
          CUSTOM QUESTS
        </div>
        {customTodos.length === 0 ? (
          <div className="todo-empty">No custom quests yet. Add one below!</div>
        ) : (
          <div className="todo-list">
            {customTodos.map((todo) => (
              <TodoRow
                key={todo._id}
                todo={todo}
                users={users}
                onComplete={onComplete}
                isCompletedByUser={isCompletedByUser}
                isFullyCompleted={isFullyCompleted}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add Todo */}
      <div className="todo-add">
        <div className="todo-add-label">ADD NEW QUEST</div>
        <div className="todo-add-row">
          <input
            className="todo-input"
            type="text"
            placeholder="Enter quest title..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          />
          <select
            className="todo-select"
            value={addingFor}
            onChange={(e) => setAddingFor(e.target.value)}
          >
            {users.map((u) => (
              <option key={u._id} value={u._id}>
                {u.avatar} {u.username}
              </option>
            ))}
          </select>
          <button className="todo-add-btn" onClick={handleAdd}>
            + Add
          </button>
        </div>
      </div>
    </div>
  );
}

function TodoRow({ todo, users, onComplete, isCompletedByUser, isFullyCompleted }) {
  const fully = isFullyCompleted(todo);

  return (
    <div className={`todo-row ${fully ? "todo-row--done" : ""}`}>
      <div className="todo-row-left">
        <div className={`todo-title ${fully ? "todo-strikethrough" : ""}`}>
          {todo.title}
        </div>
        <div className="todo-pts-tag">{todo.points_value} pts base</div>
      </div>
      <div className="todo-row-right">
        {users.map((u, i) => {
          const done = isCompletedByUser(todo, u._id);
          const cls = i === 0 ? "p1" : "p2";
          return (
            <button
              key={u._id}
              className={`todo-complete-btn todo-complete-btn--${cls} ${done ? "todo-complete-btn--done" : ""}`}
              onClick={() => !done && onComplete(todo._id, u._id)}
              disabled={done}
              title={done ? `${u.username} completed` : `Mark done for ${u.username}`}
            >
              {done ? "✓" : u.avatar}
            </button>
          );
        })}
      </div>
    </div>
  );
}