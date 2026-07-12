import { useEffect, useState } from 'react';
import './App.css';

const API_BASE = '/api/todos';

function App() {
  const [todos, setTodos] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [filter, setFilter] = useState('all'); // all | active | completed
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTodos();
  }, []);

  async function fetchTodos() {
    try {
      setLoading(true);
      const res = await fetch(API_BASE);
      if (!res.ok) throw new Error('failed to load todos');
      setTodos(await res.json());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function addTodo(e) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const res = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    if (!res.ok) return;
    const todo = await res.json();
    setTodos((prev) => [todo, ...prev]);
    setNewTitle('');
  }

  async function toggleTodo(todo) {
    const res = await fetch(`${API_BASE}/${todo.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: !todo.completed }),
    });
    if (!res.ok) return;
    const updated = await res.json();
    setTodos((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  async function deleteTodo(id) {
    const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) return;
    setTodos((prev) => prev.filter((t) => t.id !== id));
  }

  function startEdit(todo) {
    setEditingId(todo.id);
    setEditingTitle(todo.title);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingTitle('');
  }

  async function saveEdit(id) {
    const title = editingTitle.trim();
    if (!title) {
      cancelEdit();
      return;
    }
    const res = await fetch(`${API_BASE}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    });
    if (res.ok) {
      const updated = await res.json();
      setTodos((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    }
    cancelEdit();
  }

  const filteredTodos = todos.filter((t) => {
    if (filter === 'active') return !t.completed;
    if (filter === 'completed') return !!t.completed;
    return true;
  });

  const activeCount = todos.filter((t) => !t.completed).length;

  return (
    <div className="app">
      <h1>TODOアプリ</h1>

      <form className="add-form" onSubmit={addTodo}>
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="新しいタスクを入力..."
          aria-label="新しいタスク"
        />
        <button type="submit">追加</button>
      </form>

      {error && <p className="error">エラー: {error}</p>}
      {loading ? (
        <p className="loading">読み込み中...</p>
      ) : (
        <>
          <div className="filters">
            {['all', 'active', 'completed'].map((f) => (
              <button
                key={f}
                className={filter === f ? 'filter-btn active' : 'filter-btn'}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'すべて' : f === 'active' ? '未完了' : '完了済み'}
              </button>
            ))}
          </div>

          <ul className="todo-list">
            {filteredTodos.length === 0 && (
              <li className="empty">タスクがありません</li>
            )}
            {filteredTodos.map((todo) => (
              <li key={todo.id} className={todo.completed ? 'completed' : ''}>
                <input
                  type="checkbox"
                  checked={!!todo.completed}
                  onChange={() => toggleTodo(todo)}
                />
                {editingId === todo.id ? (
                  <input
                    type="text"
                    className="edit-input"
                    value={editingTitle}
                    autoFocus
                    onChange={(e) => setEditingTitle(e.target.value)}
                    onBlur={() => saveEdit(todo.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEdit(todo.id);
                      if (e.key === 'Escape') cancelEdit();
                    }}
                  />
                ) : (
                  <span className="title" onDoubleClick={() => startEdit(todo)}>
                    {todo.title}
                  </span>
                )}
                <button className="delete-btn" onClick={() => deleteTodo(todo.id)}>
                  削除
                </button>
              </li>
            ))}
          </ul>

          <p className="count">残り {activeCount} 件</p>
        </>
      )}
    </div>
  );
}

export default App;
