// Focus timer · by Mayank Pugalia · https://mayank-pugalia-portfolio.vercel.app
// Plain JavaScript, no build step, no dependencies.

// Shared helpers for the lab tools: safe storage, number formats, and a note for anyone reading the console.
window.Lab = (() => {
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(`lab:${key}`); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(`lab:${key}`, JSON.stringify(value)); return true; } catch (e) { return false; }
    },
  };
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const inr = (n, digits = 0) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return { store, pad, dayKey, inr, esc };
})();

console.log(
  '%cYou opened the console on a weekend project. I like that kind of curiosity.%c\n' +
  'Day job: Anaplan models, SQL and Power BI for finance teams. Say hi: mayankpugalia06@gmail.com',
  'font: 600 14px system-ui; color: #A0532E', 'font: 13px system-ui'
);


// Theme: dark by default, the button switches and remembers the choice.
(() => {
  const root = document.documentElement;
  const btn = document.querySelector('[data-theme-toggle]');
  const meta = document.querySelector('meta[name="theme-color"]');
  const paint = () => {
    const dark = root.dataset.theme !== 'light';
    if (meta) meta.content = dark ? '#161414' : '#E8E4E0';
    if (btn) { btn.textContent = dark ? 'Light' : 'Dark'; btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme'); }
  };
  paint();
  if (btn) btn.addEventListener('click', () => {
    root.classList.add('theming');
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* storage blocked */ }
    paint();
    setTimeout(() => root.classList.remove('theming'), 450);
  });
})();

// #1 Timer: pomodoro with a progress ring, a chime, notifications and today's log.
(() => {
  const { store, pad, dayKey } = window.Lab;
  const $ = (s) => document.querySelector(s);
  const dial = $('[data-dial]');
  const fill = $('[data-fill]');
  const timeEl = $('[data-time]');
  const modeEl = $('[data-mode]');
  const taskEl = $('[data-task]');
  const startBtn = $('[data-start]');
  const startLabel = $('[data-start-label]');
  const startIcon = $('[data-start] .btn__go svg');
  const statusEl = $('[data-status]');
  const notifyBtn = $('[data-notify]');
  const notifyNote = $('[data-notify-note]');
  const logEl = $('[data-log]');
  const baseTitle = document.title;

  const saved = store.get('timer:settings', { len: '25-5', task: 'Anaplan module' });
  const pick = (name, value) => { const el = document.querySelector(`input[name="${name}"][value="${value}"]`); if (el) el.checked = true; };
  pick('len', saved.len); pick('task', saved.task);

  const lengths = () => {
    const [f, b] = document.querySelector('input[name="len"]:checked').value.split('-').map(Number);
    return { focus: f * 60, break: b * 60 };
  };
  const task = () => document.querySelector('input[name="task"]:checked').value;

  let mode = 'focus';
  let total = lengths().focus;
  let remaining = total;
  let endAt = 0;
  let timer = 0;

  const fmt = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;

  const draw = () => {
    const secs = Math.max(0, Math.ceil(remaining));
    timeEl.textContent = fmt(secs);
    modeEl.textContent = mode === 'focus' ? 'Focus' : 'Break';
    taskEl.textContent = mode === 'focus' ? task() : 'Stand up, drink water';
    dial.classList.toggle('is-break', mode === 'break');
    fill.setAttribute('stroke-dashoffset', String(100 - (remaining / total) * 100));
    document.title = endAt ? `${fmt(secs)} · ${mode === 'focus' ? 'Focus' : 'Break'}` : baseTitle;
    startLabel.textContent = endAt ? 'Pause' : remaining < total ? 'Resume' : 'Start';
    startIcon.innerHTML = endAt ? '<path d="M4.5 3.5h2.5v9H4.5zM9 3.5h2.5v9H9z"/>' : '<path d="M5 3.5v9l7-4.5z"/>';
  };

  // Today's log
  const readLog = () => { const l = store.get('timer:log', null); return l && l.date === dayKey() ? l.items : []; };
  const drawLog = () => {
    const items = readLog();
    $('[data-blocks]').textContent = items.length;
    $('[data-mins]').textContent = items.reduce((s, x) => s + x.min, 0);
    logEl.innerHTML = items.length
      ? items.slice().reverse().map((x) => `<li><span>${window.Lab.esc(x.task)}</span><span>${x.at} · ${x.min} min</span></li>`).join('')
      : '<li class="empty"><span>No blocks yet. The first one is the hardest.</span></li>';
  };
  const addLog = (min) => {
    const now = new Date();
    const items = readLog();
    items.push({ task: task(), min, at: `${pad(now.getHours())}:${pad(now.getMinutes())}` });
    store.set('timer:log', { date: dayKey(), items });
    drawLog();
  };

  // Sound: two soft sine notes. Created on first user gesture so browsers allow it.
  let audio;
  const chime = () => {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      [[660, 0], [880, 0.22]].forEach(([f, t]) => {
        const o = audio.createOscillator(); const g = audio.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, audio.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.25, audio.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + t + 0.9);
        o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 1);
      });
    } catch (e) { /* no audio */ }
  };

  const notify = (title, body) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(title, { body, icon: 'favicon.svg', tag: 'lab-timer' }); } catch (e) { /* some mobile browsers only allow this from a service worker */ }
    }
  };

  const stop = () => { clearInterval(timer); timer = 0; endAt = 0; };

  const finish = () => {
    stop();
    chime();
    if (mode === 'focus') {
      addLog(Math.round(total / 60));
      notify('Focus block done', `${task()}: ${Math.round(total / 60)} minutes. Take your break.`);
      statusEl.textContent = 'Block done and logged. Break is ready when you are.';
      mode = 'break';
    } else {
      notify('Break over', 'Back to it.');
      statusEl.textContent = 'Break over. Start the next block.';
      mode = 'focus';
    }
    total = lengths()[mode];
    remaining = total;
    draw();
  };

  const tick = () => {
    remaining = (endAt - Date.now()) / 1000;
    if (remaining <= 0) { remaining = 0; finish(); return; }
    draw();
  };

  const start = () => {
    if (endAt) { // pause
      remaining = (endAt - Date.now()) / 1000;
      stop(); statusEl.textContent = 'Paused.'; draw(); return;
    }
    if (audio && audio.state === 'suspended') audio.resume();
    endAt = Date.now() + remaining * 1000;
    statusEl.textContent = mode === 'focus' ? `Focusing: ${task()}.` : 'On a break.';
    timer = setInterval(tick, 250);
    tick();
  };

  const reset = () => { stop(); total = lengths()[mode]; remaining = total; statusEl.textContent = 'Reset.'; draw(); };

  startBtn.addEventListener('click', start);
  $('[data-reset]').addEventListener('click', reset);
  $('[data-skip]').addEventListener('click', () => {
    stop(); mode = mode === 'focus' ? 'break' : 'focus'; total = lengths()[mode]; remaining = total;
    statusEl.textContent = mode === 'focus' ? 'Skipped the break.' : 'Skipped to the break. Skipped blocks are not logged.'; draw();
  });

  document.querySelectorAll('input[name="len"], input[name="task"]').forEach((el) => el.addEventListener('change', () => {
    store.set('timer:settings', { len: document.querySelector('input[name="len"]:checked').value, task: task() });
    if (el.name === 'len' && !endAt) { total = lengths()[mode]; remaining = total; }
    draw();
  }));

  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.repeat) return;
    if (e.target.closest('input, textarea, select, button, a, summary')) return;
    e.preventDefault(); start();
  });

  // Notification permission, asked only on click.
  const drawNotify = () => {
    if (!('Notification' in window)) { notifyBtn.disabled = true; notifyNote.textContent = 'This browser cannot show notifications. The chime still plays.'; return; }
    if (Notification.permission === 'granted') { notifyBtn.textContent = 'Notifications are on'; notifyBtn.disabled = true; }
    else if (Notification.permission === 'denied') { notifyBtn.disabled = true; notifyNote.textContent = 'Notifications are blocked for this site. Allow them in your browser settings to get alerts.'; }
  };
  notifyBtn.addEventListener('click', () => {
    const p = Notification.requestPermission();
    if (p && p.then) p.then(drawNotify); else setTimeout(drawNotify, 500);
  });
  drawNotify();

  drawLog();
  draw();
})();
