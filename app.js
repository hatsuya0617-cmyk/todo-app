'use strict';

// ─── State ───────────────────────────────────────────────────────────────────

let todos = [];
let currentFilter = 'all';

// ─── DOM refs ────────────────────────────────────────────────────────────────

const todoInput = document.getElementById('todoInput');
const addBtn    = document.getElementById('addBtn');
const todoList  = document.getElementById('todoList');
const countEl   = document.getElementById('count');
const clearBtn  = document.getElementById('clearBtn');
const filterBtns = document.querySelectorAll('.filter-btn');

// ─── Persistence ─────────────────────────────────────────────────────────────

function load() {
  try {
    const raw = localStorage.getItem('todos-app-v1');
    if (raw) todos = JSON.parse(raw);
  } catch {
    todos = [];
  }
}

function save() {
  localStorage.setItem('todos-app-v1', JSON.stringify(todos));
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function filteredTodos() {
  if (currentFilter === 'active')    return todos.filter(t => !t.completed);
  if (currentFilter === 'completed') return todos.filter(t =>  t.completed);
  return todos;
}

// ─── CRUD ────────────────────────────────────────────────────────────────────

function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return false;

  todos.unshift({ id: uid(), text: trimmed, completed: false });
  save();
  render();
  return true;
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  save();
  render();
}

function toggleTodo(id) {
  todos = todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
  save();
  render();
}

function updateText(id, newText) {
  const trimmed = newText.trim();
  if (!trimmed) {
    deleteTodo(id);
    return;
  }
  todos = todos.map(t => t.id === id ? { ...t, text: trimmed } : t);
  save();
  render();
}

function clearCompleted() {
  todos = todos.filter(t => !t.completed);
  save();
  render();
}

// ─── Render ───────────────────────────────────────────────────────────────────

function render() {
  const visible     = filteredTodos();
  const activeCount = todos.filter(t => !t.completed).length;
  const hasCompleted = todos.some(t => t.completed);

  // Footer
  countEl.textContent = `${activeCount} 件の未完了タスク`;
  clearBtn.classList.toggle('hidden', !hasCompleted);

  // Empty state
  if (visible.length === 0) {
    const messages = {
      all:       '<span class="empty-icon">📋</span>タスクがありません<br>新しいタスクを追加しましょう！',
      active:    '<span class="empty-icon">✅</span>未完了のタスクはありません',
      completed: '<span class="empty-icon">🎉</span>完了済みのタスクはありません',
    };
    todoList.innerHTML = `<li class="empty-state">${messages[currentFilter]}</li>`;
    return;
  }

  todoList.innerHTML = visible.map(todo => `
    <li class="todo-item${todo.completed ? ' completed' : ''}" data-id="${todo.id}">
      <button
        class="checkbox${todo.completed ? ' checked' : ''}"
        data-action="toggle"
        aria-label="${todo.completed ? '未完了に戻す' : '完了にする'}"
      >${todo.completed ? '✓' : ''}</button>
      <span class="todo-text" data-action="edit" title="ダブルクリックで編集">${escapeHtml(todo.text)}</span>
      <button class="delete-btn" data-action="delete" aria-label="削除">✕</button>
    </li>
  `).join('');
}

// ─── Inline editing ──────────────────────────────────────────────────────────

function startEditing(item) {
  const id = item.dataset.id;
  const todo = todos.find(t => t.id === id);
  if (!todo) return;

  const textEl = item.querySelector('.todo-text');
  const input  = document.createElement('input');
  input.type      = 'text';
  input.className = 'edit-input';
  input.value     = todo.text;
  input.maxLength = 200;

  textEl.replaceWith(input);
  input.focus();
  input.select();

  let committed = false;

  function commit() {
    if (committed) return;
    committed = true;
    updateText(id, input.value);
  }

  function cancel() {
    if (committed) return;
    committed = true;
    render();
  }

  input.addEventListener('blur',    commit);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter')  { e.preventDefault(); commit(); }
    if (e.key === 'Escape') { e.preventDefault(); cancel(); }
  });
}

// ─── Event listeners ─────────────────────────────────────────────────────────

addBtn.addEventListener('click', () => {
  if (addTodo(todoInput.value)) {
    todoInput.value = '';
    todoInput.focus();
  }
});

todoInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    if (addTodo(todoInput.value)) {
      todoInput.value = '';
    }
  }
});

// Delegated click: toggle / delete
todoList.addEventListener('click', e => {
  const item = e.target.closest('.todo-item');
  if (!item) return;
  const action = e.target.closest('[data-action]')?.dataset.action;
  if (!action) return;

  const id = item.dataset.id;
  if (action === 'toggle') toggleTodo(id);
  if (action === 'delete') deleteTodo(id);
});

// Delegated dblclick: edit
todoList.addEventListener('dblclick', e => {
  const textEl = e.target.closest('.todo-text');
  if (!textEl) return;
  const item = textEl.closest('.todo-item');
  startEditing(item);
});

// Filter buttons
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

clearBtn.addEventListener('click', clearCompleted);

// ─── Boot ────────────────────────────────────────────────────────────────────

load();
render();
