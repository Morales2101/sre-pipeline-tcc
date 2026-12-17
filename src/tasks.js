'use strict';

/**
 * Regras de negócio da lista de tarefas.
 * Funções puras para facilitar os testes automatizados.
 */

const MAX_TITLE_LENGTH = 120;

function validateTitle(title) {
  if (typeof title !== 'string') {
    return { ok: false, error: 'O título precisa ser um texto.' };
  }
  const trimmed = title.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: 'O título não pode ser vazio.' };
  }
  if (trimmed.length > MAX_TITLE_LENGTH) {
    return { ok: false, error: `O título pode ter no máximo ${MAX_TITLE_LENGTH} caracteres.` };
  }
  return { ok: true, value: trimmed };
}

function createTask(title, now = Date.now()) {
  const result = validateTitle(title);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return {
    id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title: result.value,
    done: false,
    createdAt: new Date(now).toISOString(),
  };
}

function toggleTask(tasks, id) {
  return tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task));
}

function removeTask(tasks, id) {
  return tasks.filter((task) => task.id !== id);
}

function summarize(tasks) {
  const done = tasks.filter((task) => task.done).length;
  return { total: tasks.length, done, pending: tasks.length - done };
}

const api = { MAX_TITLE_LENGTH, validateTitle, createTask, toggleTask, removeTask, summarize };

// Funciona tanto no Node (testes/servidor) quanto no navegador (front-end).
if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
} else if (typeof window !== 'undefined') {
  window.Tasks = api;
}
