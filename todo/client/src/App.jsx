import { useEffect, useState } from 'react';
import './App.css';
import * as store from './storage';

function App() {
  const [todos, setTodos] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [filter, setFilter] = useState('all'); // all | active | completed
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  useEffect(() => {
    setTodos(store.getTodos());
  }, []);

  function addTodo(e) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const todo = store.addTodo(title);
    setTodos((prev) => [todo, ...prev]);
    setNewTitle('');
  }

  function toggleTodo(todo) {
    const updated = store.updateTodo(todo.id, { completed: !todo.completed });
    setTodos((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  }

  function deleteTodo(id) {
    store.deleteTodo(id);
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

  function saveEdit(id) {
    const title = editingTitle.trim();
    if (title) {
      const updated = store.updateTodo(id, { title });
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
    </div>
  );
}

export default App;
