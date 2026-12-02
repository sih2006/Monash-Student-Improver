// The improver in the browser: loads the stats, draws the screen, and runs the commands from data-action.

import { createApi } from './api.js';
import { esc } from './format.js';
import { mountFigure } from './figure.js';
import { runTest } from './runner.js';
import { pageView } from './view.js';

const $ = (sel, root = document) => root.querySelector(sel);
const storage = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* carry on without it */ } }
};
const api = createApi({ getToken: () => storage.get('token') ?? '' });
const view = $('#view'), status = $('#status');
const state = { data: null, scene: storage.get('statScene') === 'mind' ? 'mind' : 'body', message: '', error: false };

function say(message, error = false) {
  state.message = message; state.error = error;
  status.hidden = !message;
  status.className = `status ${error ? 'warn' : ''}`;
  status.innerHTML = message ? `<span>${esc(message)}</span><button type="button" class="link" data-dismiss>Close</button>` : '';
}

function render() {
  if (!state.data) return;
  const open = [...view.querySelectorAll('details[open][data-key]')].map((d) => d.dataset.key);
  view.innerHTML = `<div class="page-head"><div class="text"><h1 class="page-title">Stats</h1>
      <p class="sub">Level ${state.data.status.level}, ${esc(state.data.status.title.toLowerCase())}. Rated from your tests and from daily life in the tracker.</p></div></div>
    ${pageView(state.data, state)}`;
  for (const key of open) view.querySelector(`details[data-key="${CSS.escape(key)}"]`)?.setAttribute('open', '');
  mountFigure(view);
}

async function act(work, done) {
  try {
    state.data = await work();
    say(done ?? '');
    render();
  } catch (error) {
    say(error.message, true);
  }
}

const formData = (form) => Object.fromEntries(new FormData(form).entries());
const COMMANDS = {
  // Body or mind: only the class changes, so the figure glides instead of being drawn again.
  setScene: (d) => {
    state.scene = d.scene === 'mind' ? 'mind' : 'body';
    storage.set('statScene', state.scene);
    const box = $('.status-window', view);
    box?.classList.toggle('mind', state.scene === 'mind');
    box?.querySelectorAll('[data-scene]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.scene === state.scene)));
  },
  startTest: (d) => {
    const g = state.data.guide;
    const test = g.tests.find((t) => t.id === d.test);
    if (test) runTest(test, { ...g, techniques: state.data.techniques }, (value) => act(() => api.logTest({ test: test.id, value: String(value) }), 'Test saved.'));
  },
  deleteTest: (d) => act(() => api.deleteTest(Number(d.id)), 'Test removed.'),
  logTest: (_, form) => act(() => api.logTest(formData(form)), 'Test saved.'),
  savePastBest: (_, form) => {
    const pastBest = {};
    for (const [key, value] of Object.entries(formData(form))) if (key.startsWith('past:') && value !== '') pastBest[key.slice(5)] = Number(value);
    return act(() => api.saveSettings({ pastBest }), 'Old records saved.');
  }
};

view.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-action]');
  if (!form || !COMMANDS[form.dataset.action]) return;
  e.preventDefault();
  COMMANDS[form.dataset.action](form.dataset, form);
});
view.addEventListener('click', (e) => {
  const button = e.target.closest('button[data-action]');
  if (button && COMMANDS[button.dataset.action]) COMMANDS[button.dataset.action](button.dataset);
});
status.addEventListener('click', (e) => { if (e.target.closest('[data-dismiss]')) say(''); });

// Dark mode, as in the tracker.
const root = document.documentElement, themeButton = $('#toggleTheme');
const syncTheme = () => { $('#toggleThemeLabel').textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; };
themeButton.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  storage.set('theme', root.dataset.theme);
  syncTheme();
});
syncTheme();

act(() => api.stats());
