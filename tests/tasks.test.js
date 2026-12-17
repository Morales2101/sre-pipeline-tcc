'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateTitle, createTask, toggleTask, removeTask, summarize, MAX_TITLE_LENGTH } = require('../src/tasks');

test('validateTitle rejeita títulos vazios', () => {
  assert.equal(validateTitle('   ').ok, false);
  assert.equal(validateTitle('').ok, false);
});

test('validateTitle rejeita valores que não são texto', () => {
  assert.equal(validateTitle(42).ok, false);
  assert.equal(validateTitle(undefined).ok, false);
});

test('validateTitle rejeita títulos longos demais', () => {
  assert.equal(validateTitle('a'.repeat(MAX_TITLE_LENGTH + 1)).ok, false);
});

test('validateTitle remove espaços nas pontas', () => {
  assert.deepEqual(validateTitle('  estudar SRE  '), { ok: true, value: 'estudar SRE' });
});

test('createTask cria tarefa pendente', () => {
  const task = createTask('Configurar pipeline', 0);
  assert.equal(task.title, 'Configurar pipeline');
  assert.equal(task.done, false);
  assert.equal(task.createdAt, '1970-01-01T00:00:00.000Z');
  assert.ok(task.id);
});

test('createTask lança erro para título inválido', () => {
  assert.throws(() => createTask(''), /vazio/);
});

test('toggleTask e removeTask não alteram o array original', () => {
  const tasks = [createTask('a'), createTask('b')];
  const toggled = toggleTask(tasks, tasks[0].id);
  assert.equal(toggled[0].done, true);
  assert.equal(tasks[0].done, false);

  const removed = removeTask(tasks, tasks[1].id);
  assert.equal(removed.length, 1);
  assert.equal(tasks.length, 2);
});

test('summarize conta tarefas concluídas e pendentes', () => {
  let tasks = [createTask('a'), createTask('b'), createTask('c')];
  tasks = toggleTask(tasks, tasks[0].id);
  assert.deepEqual(summarize(tasks), { total: 3, done: 1, pending: 2 });
});
