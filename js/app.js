(() => {
  const $ = s => document.querySelector(s);
  const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const S = Store, todayKey = () => S.key(new Date());
  const fmt = ts => new Date(ts).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  let cur = todayKey(), busy = false, dragFrom = null, cy, cm, tt;

  S.onError = msg => toast(msg);
  S.load();
  document.documentElement.dataset.theme = S.theme;

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
  function ask(title, msg, ok) {
    const d = $('#dlgConfirm'); $('#cTitle').textContent = title; $('#cMsg').textContent = msg; $('#cOk').textContent = ok;
    return new Promise(res => { d.addEventListener('close', () => res(d.returnValue === 'yes'), { once: true }); d.showModal(); });
  }
  const doy = k => { const d = S.parse(k); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5); };
  const yearLen = y => (new Date(y, 1, 29).getMonth() === 1 ? 366 : 365);

  function render() {
    const d = S.parse(cur), p = S.get(cur);
    $('#weekday').textContent = d.toLocaleDateString('en-US', { weekday: 'long' });
    $('#fullDate').textContent = d.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }) + (cur === todayKey() ? ' (today)' : '');
    $('#monthLabel').textContent = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    $('#pageNo').textContent = `Page ${doy(cur)} of ${yearLen(d.getFullYear())}`;
    $('#created').textContent = p.createdAt ? `Started ${fmt(p.createdAt)}` : 'Unused page';
    $('#jump').value = cur;
    const pc = S.pct(p), done = p.tasks.filter(t => t.done).length;
    $('#dayBar').style.width = pc + '%';
    $('#dayText').textContent = p.tasks.length ? `${done} of ${p.tasks.length} done · ${pc}%` : '';
    $('#empty').hidden = p.tasks.length > 0;
    $('#list').replaceChildren(...p.tasks.map((t, i) => taskEl(t, i, p)));
    const n = $('#notes'); if (document.activeElement !== n) n.value = p.notes;
  }

  function taskEl(t, i, p) {
    const li = E('li', 'task' + (t.done ? ' done' : '') + (t.star ? ' starred' : ''));
    const grip = E('span', 'grip', '⋮⋮'); grip.draggable = true; grip.title = 'Drag to reorder';
    grip.ondragstart = e => { dragFrom = i; e.dataTransfer.setDragImage(li, 10, 10); e.dataTransfer.effectAllowed = 'move'; };
    li.ondragover = e => { if (dragFrom !== null) e.preventDefault(); };
    li.ondrop = e => { e.preventDefault(); if (dragFrom !== null) move(dragFrom, i); dragFrom = null; };
    const cb = E('input'); cb.type = 'checkbox'; cb.checked = t.done; cb.ariaLabel = 'Mark done';
    cb.onchange = () => { t.done = cb.checked; t.doneAt = t.done ? Date.now() : null; S.save(); render(); };
    const box = E('div', 'tbox'), tx = E('span', 'txt', t.text);
    tx.contentEditable = 'true'; tx.spellcheck = false;
    tx.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); tx.blur(); } };
    tx.onblur = () => { const v = tx.textContent.trim(); if (!v) { tx.textContent = t.text; toast('A task cannot be empty.'); return; } if (v !== t.text) { t.text = v; S.save(); } };
    box.append(tx);
    if (t.done && t.doneAt) box.append(E('small', '', 'Done ' + fmt(t.doneAt)));
    if (t.from && !t.done) box.append(E('small', '', 'Carried from ' + S.parse(t.from).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })));
    const pr = E('button', 'pr ' + (t.prio || 'none'), t.prio || 'priority'); pr.title = 'Change priority';
    pr.onclick = () => { const o = ['', 'low', 'medium', 'high']; t.prio = o[(o.indexOf(t.prio || '') + 1) % 4]; S.save(); render(); };
    const st = E('button', 'ico star', t.star ? '★' : '☆'); st.title = 'Mark important'; st.onclick = () => { t.star = !t.star; S.save(); render(); };
    const up = E('button', 'ico', '↑'); up.title = 'Move up'; up.disabled = i === 0; up.onclick = () => move(i, i - 1);
    const dn = E('button', 'ico', '↓'); dn.title = 'Move down'; dn.disabled = i === p.tasks.length - 1; dn.onclick = () => move(i, i + 1);
    const del = E('button', 'ico', '✕'); del.title = 'Delete task'; del.ariaLabel = 'Delete task';
    del.onclick = async () => { if (await ask('Delete this task?', `“${t.text}” will be removed from this page.`, 'Delete')) { p.tasks.splice(i, 1); S.save(); render(); toast('Task deleted.'); } };
    const act = E('div', 'acts'); act.append(pr, st, up, dn, del);
    li.append(grip, cb, box, act); return li;
  }
  function move(a, b) { const t = S.ensure(cur).tasks; if (b < 0 || b >= t.length || a === b) return; t.splice(b, 0, t.splice(a, 1)[0]); S.save(); render(); }

  $('#addForm').onsubmit = e => {
    e.preventDefault(); const inp = $('#newTask'), v = inp.value.trim(); if (!v) return;
    const p = S.ensure(cur);
    if (!p.tasks.length && !p.createdAt) p.createdAt = Date.now(); // set once, never edited
    p.tasks.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: v, done: false, doneAt: null, star: false, prio: '', createdAt: Date.now() });
    if (S.save()) { inp.value = ''; render(); }
  };
  $('#notes').oninput = e => { S.ensure(cur).notes = e.target.value; S.save(); };

  function go(k, dir) {
    if (k === cur || busy) return; busy = true; const pg = $('#page');
    dir = dir || (k > cur ? 'next' : 'prev'); pg.className = 'page out-' + dir;
    setTimeout(() => { cur = k; render(); pg.className = 'page in-' + dir; setTimeout(() => { pg.className = 'page'; busy = false; }, 340); }, 260);
  }
  const shift = n => { const d = S.parse(cur); d.setDate(d.getDate() + n); return S.key(d); };
  $('#prev').onclick = () => go(shift(-1), 'prev');
  $('#next').onclick = () => go(shift(1), 'next');
  $('#today').onclick = () => go(todayKey());
  $('#jump').onchange = e => { const v = e.target.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { toast('Pick a valid date.'); render(); return; } go(v); };
  document.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,[contenteditable],dialog') || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowLeft') $('#prev').click();
    if (e.key === 'ArrowRight') $('#next').click();
  });

  /* Month overview */
  function renderMonth() {
    const s = S.month(cy, cm), first = new Date(cy, cm, 1);
    $('#mTitle').textContent = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) + ` (${S.daysIn(cy, cm)} days)`;
    $('#tiles').replaceChildren(...[['Total', s.total], ['Done', s.done], ['Pending', s.pending], ['Month', s.pct + '%']].map(([l, v]) => { const d = E('div', 'tile'); d.append(E('b', '', v), E('span', '', l)); return d; }));
    const cal = $('#cal'); cal.replaceChildren(...['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => E('i', 'dow', x)));
    for (let i = 0; i < first.getDay(); i++) cal.append(E('i'));
    s.days.forEach(x => {
      const k = `${cy}-${S.pad(cm + 1)}-${S.pad(x.d)}`, b = E('button', 'day' + (k === cur ? ' sel' : '') + (k === todayKey() ? ' tdy' : ''), x.d);
      b.style.setProperty('--p', x.p + '%'); b.title = x.t ? `${x.c}/${x.t} done (${x.p}%)` : 'No tasks';
      b.onclick = () => { $('#dlgMonth').close(); go(k); }; cal.append(b);
    });
    $('#chart').replaceChildren(...s.days.map(x => { const c = E('span'); c.style.setProperty('--h', Math.max(x.p, x.t ? 4 : 1) + '%'); c.title = `Day ${x.d}: ${x.p}%`; return c; }));
  }
  const openMonth = () => { const d = S.parse(cur); cy = d.getFullYear(); cm = d.getMonth(); renderMonth(); $('#dlgMonth').showModal(); };
  const stepMonth = n => { const d = new Date(cy, cm + n, 1); cy = d.getFullYear(); cm = d.getMonth(); renderMonth(); };
  $('#btnMonth').onclick = openMonth; $('#mPrev').onclick = () => stepMonth(-1); $('#mNext').onclick = () => stepMonth(1);
  $('#dlgMonth').addEventListener('click', e => { if (e.target.id === 'dlgMonth') e.target.close(); });

  /* Theme, clear, reset */
  $('#btnTheme').onclick = () => { const t = S.theme === 'dark' ? 'light' : 'dark'; S.theme = t; document.documentElement.dataset.theme = t; };
  const closeMenu = () => document.querySelector('.menu').removeAttribute('open');
  $('#btnClear').onclick = async () => {
    closeMenu(); const p = S.get(cur);
    if (!p.tasks.length && !p.notes) { toast('This page is already empty.'); return; }
    if (await ask('Clear this page?', `All ${p.tasks.length} task(s) and the notes on this page will be removed. Other pages are not affected.`, 'Clear page')) {
      const q = S.ensure(cur); q.tasks = []; q.notes = ''; q.createdAt = null; S.save(); render(); toast('Page cleared.');
    }
  };
  $('#btnReset').onclick = async () => {
    closeMenu();
    if (await ask('Reset the whole notebook?', 'Every page, task, note and timestamp will be permanently deleted. This cannot be undone.', 'Delete everything')) { if (S.reset()) { render(); toast('Notebook reset.'); } }
  };

  /* Carry forward unfinished tasks to today */
  function carryForward() {
    const today = todayKey();
    let n = 0, dest = null;
    for (const k of S.keys().filter(k => k < today).sort()) {
      const p = S.get(k), pending = p.tasks.filter(t => !t.done);
      if (!pending.length) continue;
      dest = dest || S.ensure(today);
      pending.forEach(t => { t.from = t.from || k; dest.tasks.push(t); });
      p.tasks = p.tasks.filter(t => t.done);
      n += pending.length;
    }
    if (n) {
      if (!dest.createdAt) dest.createdAt = Date.now();
      S.save();
      toast(`${n} unfinished task(s) carried forward to today`);
    }
  }

  /* Text size controls */
  function applySizes() {
    const r = document.documentElement.style;
    r.setProperty('--ui', S.ui);
    r.setProperty('--task', S.task);
  }
  const step = (key, d, min, max) => { S[key] = Math.min(max, Math.max(min, Math.round((S[key] + d) * 100) / 100)); applySizes(); };
  $('#uiMinus').onclick = () => step('ui', -0.1, 0.8, 1.4);
  $('#uiPlus').onclick = () => step('ui', 0.1, 0.8, 1.4);
  $('#tkMinus').onclick = () => step('task', -0.1, 0.7, 1.6);
  $('#tkPlus').onclick = () => step('task', 0.1, 0.7, 1.6);

  applySizes();
  carryForward();
  render();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { carryForward(); render(); } });
})();
