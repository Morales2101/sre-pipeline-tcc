'use strict';

(function () {
  const STORAGE_KEY = 'sre-pipeline-tasks';
  const { createTask, toggleTask, removeTask, summarize } = window.Tasks;

  const form = document.getElementById('task-form');
  const input = document.getElementById('task-input');
  const list = document.getElementById('task-list');
  const errorEl = document.getElementById('error');
  const summaryEl = document.getElementById('summary');
  const clearDoneBtn = document.getElementById('clear-done');

  let tasks = load();

  function load() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }

  function render() {
    list.replaceChildren(
      ...tasks.map((task) => {
        const li = document.createElement('li');
        li.className = task.done ? 'done' : '';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = task.done;
        checkbox.setAttribute('aria-label', `Concluir "${task.title}"`);
        checkbox.addEventListener('change', () => update(toggleTask(tasks, task.id)));

        const span = document.createElement('span');
        span.textContent = task.title; // textContent evita XSS

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'remove';
        remove.textContent = '×';
        remove.setAttribute('aria-label', `Remover "${task.title}"`);
        remove.addEventListener('click', () => update(removeTask(tasks, task.id)));

        li.append(checkbox, span, remove);
        return li;
      })
    );

    const { total, done, pending } = summarize(tasks);
    summaryEl.textContent = total === 0
      ? 'Nenhuma tarefa'
      : `${pending} pendente(s) · ${done} concluída(s)`;
  }

  function update(next) {
    tasks = next;
    save();
    render();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      update([...tasks, createTask(input.value)]);
      input.value = '';
      errorEl.textContent = '';
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });

  clearDoneBtn.addEventListener('click', () => update(tasks.filter((t) => !t.done)));

  // Mostra a versão publicada (quando servida pelo container)
  fetch('version')
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && data.version) {
        document.getElementById('build-version').textContent = data.version;
      }
    })
    .catch(() => {});

  render();
})();
