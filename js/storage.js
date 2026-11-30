/* Persistence + date helpers. All dates are local "YYYY-MM-DD" keys (leap years handled by Date). */
const Store = (() => {
  const KEY = 'daily-notebook:v1';
  const pad = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
  const blank = () => ({ createdAt: null, notes: '', tasks: [] });
  let state = { pages: {}, theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light' };
  let onError = () => {};

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s.pages === 'object') state = { ...state, ...s };
    } catch (e) { onError('Saved data could not be read. Starting with a fresh notebook.'); }
  }
  function save() {
    try {
      for (const k of Object.keys(state.pages)) { // drop untouched pages
        const p = state.pages[k]; if (!p.tasks.length && !p.notes && !p.createdAt) delete state.pages[k];
      }
      localStorage.setItem(KEY, JSON.stringify(state)); return true;
    } catch (e) { onError('Could not save. Storage may be full or blocked.'); return false; }
  }
  const get = k => state.pages[k] || blank();
  const ensure = k => state.pages[k] || (state.pages[k] = blank());
  const pct = p => p.tasks.length ? Math.round(p.tasks.filter(t => t.done).length / p.tasks.length * 100) : 0;
  function month(y, m) {
    let total = 0, done = 0; const days = [];
    for (let d = 1; d <= daysIn(y, m); d++) {
      const p = get(`${y}-${pad(m + 1)}-${pad(d)}`), c = p.tasks.filter(t => t.done).length;
      total += p.tasks.length; done += c; days.push({ d, t: p.tasks.length, c, p: pct(p) });
    }
    return { total, done, pending: total - done, pct: total ? Math.round(done / total * 100) : 0, days };
  }
  return {
    pad, key, parse, daysIn, get, ensure, pct, month, load, save,
    set onError(f) { onError = f; },
    get theme() { return state.theme; }, set theme(v) { state.theme = v; save(); },
    get ui() { return state.ui || 1; }, set ui(v) { state.ui = v; save(); },
    get task() { return state.task || 1; }, set task(v) { state.task = v; save(); },
    keys() { return Object.keys(state.pages); },
    reset() { state.pages = {}; return save(); }
  };
})();
