const STORAGE_KEY = 'todo-app:todos';

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeAll(todos) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function nextId(todos) {
  return todos.reduce((max, t) => Math.max(max, t.id), 0) + 1;
}

export function getTodos() {
  return readAll().sort((a, b) => b.id - a.id);
}

export function addTodo(title) {
  const todos = readAll();
  const todo = {
    id: nextId(todos),
    title,
    completed: 0,
    created_at: new Date().toISOString(),
  };
  todos.push(todo);
  writeAll(todos);
  return todo;
}

export function updateTodo(id, changes) {
  const todos = readAll();
  const idx = todos.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  todos[idx] = { ...todos[idx], ...changes };
  writeAll(todos);
  return todos[idx];
}

export function deleteTodo(id) {
  const todos = readAll();
  writeAll(todos.filter((t) => t.id !== id));
}
