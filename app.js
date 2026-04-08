/* ══════════════════════════════════════════
   MIND-TRACK — Application Logic
   ══════════════════════════════════════════ */

'use strict';

// ─── CONSTANTS ───────────────────────────────────────────
const MONTHS = ['January','February','March','April','May','June',
  'July','August','September','October','November','December'];
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

// ─── STATE ───────────────────────────────────────────────
let state = {
  currentUser: null,
  entries: [],
  currentIdx: 0,
  isAnimating: false,
};

let saveTimer = null;

// ─── STORAGE HELPERS ─────────────────────────────────────
function storageKey(user) { return `mindtrack_${user}`; }
function usersKey() { return 'mindtrack_users'; }

function getUsers() {
  try { return JSON.parse(localStorage.getItem(usersKey()) || '{}'); } catch(e) { return {}; }
}
function saveUsers(u) {
  localStorage.setItem(usersKey(), JSON.stringify(u));
}

function loadEntries(user) {
  try {
    const raw = localStorage.getItem(storageKey(user));
    return raw ? JSON.parse(raw) : [];
  } catch(e) { return []; }
}

function persistEntries() {
  localStorage.setItem(storageKey(state.currentUser), JSON.stringify(state.entries));
}

// ─── DATE HELPERS ─────────────────────────────────────────
function todayStr() {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth()+1)}-${pad(n.getDate())}`;
}

function pad(n) { return String(n).padStart(2,'0'); }

function formatDate(d) {
  const dt = new Date(d + 'T12:00:00');
  return `${DAYS[dt.getDay()]}, ${MONTHS[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`;
}

function formatDateShort(d) {
  const dt = new Date(d + 'T12:00:00');
  return `${MONTHS[dt.getMonth()].slice(0,3)} ${dt.getDate()}, ${dt.getFullYear()}`;
}

function nextDateStr(d) {
  const dt = new Date(d + 'T12:00:00');
  dt.setDate(dt.getDate() + 1);
  return `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())}`;
}

// ─── ENTRY FACTORY ───────────────────────────────────────
function newEntry(dateStr) {
  return {
    id: Date.now() + Math.random(),
    date: dateStr,
    bookmarked: false,
    reflection: '',
    gratitude: ['', '', ''],
    goals: [
      { text: '', done: false },
      { text: '', done: false },
      { text: '', done: false }
    ],
    minddump: ''
  };
}

// ─── AUTH ─────────────────────────────────────────────────
function switchTab(tab) {
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-signup').classList.toggle('hidden', tab !== 'signup');
  document.getElementById('login-error').classList.add('hidden');
  document.getElementById('signup-error').classList.add('hidden');
}

function doLogin() {
  const u = document.getElementById('login-user').value.trim();
  const p = document.getElementById('login-pass').value;
  const err = document.getElementById('login-error');

  if (!u) { err.textContent = 'Please enter your username'; err.classList.remove('hidden'); return; }

  const users = getUsers();
  if (!users[u]) { err.textContent = 'User not found'; err.classList.remove('hidden'); return; }
  if (users[u].password !== btoa(p)) { err.textContent = 'Incorrect password'; err.classList.remove('hidden'); return; }

  err.classList.add('hidden');
  openDiary(u, users[u].name);
}

function doSignup() {
  const name = document.getElementById('signup-name').value.trim();
  const u = document.getElementById('signup-user').value.trim();
  const p = document.getElementById('signup-pass').value;
  const err = document.getElementById('signup-error');

  if (!name) { err.textContent = 'Please enter your name'; err.classList.remove('hidden'); return; }
  if (!u) { err.textContent = 'Please choose a username'; err.classList.remove('hidden'); return; }
  if (p.length < 4) { err.textContent = 'Password must be at least 4 characters'; err.classList.remove('hidden'); return; }

  const users = getUsers();
  if (users[u]) { err.textContent = 'Username already taken'; err.classList.remove('hidden'); return; }

  users[u] = { name, password: btoa(p) };
  saveUsers(users);
  err.classList.add('hidden');
  openDiary(u, name);
}

function doLogout() {
  saveCurrentEntry();
  state.currentUser = null;
  state.entries = [];
  state.currentIdx = 0;
  document.getElementById('app-screen').classList.add('hidden');
  document.getElementById('login-screen').classList.remove('active');
  document.getElementById('login-screen').style.display = 'flex';
  // reset fields
  document.getElementById('login-user').value = '';
  document.getElementById('login-pass').value = '';
  switchTab('login');
}

function openDiary(username, displayName) {
  state.currentUser = username;

  // Load entries
  let entries = loadEntries(username);
  if (!entries.length) entries = [newEntry(todayStr())];
  state.entries = entries;
  state.currentIdx = entries.length - 1;

  // Book opening animation
  document.getElementById('front-cover').style.animation = 'coverOpen 1.1s cubic-bezier(0.4,0,0.2,1) forwards';

  setTimeout(() => {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app-screen').classList.remove('hidden');
    document.getElementById('tb-owner').textContent = `— ${displayName}`;
    initFlipbook();
    renderSpread();
    renderSidebar();
  }, 1050);
}

// ─── FLIPBOOK SIZING ──────────────────────────────────────
function initFlipbook() {
  resizeFlipbook();
  window.addEventListener('resize', resizeFlipbook);
}

function resizeFlipbook() {
  const container = document.getElementById('flipbook-container');
  const flipbook = document.getElementById('flipbook');
  const isMobile = window.innerWidth <= 768;

  const availH = container.offsetHeight;
  const availW = container.offsetWidth;

  if (isMobile) {
    const pageW = Math.min(availW - 24, 400);
    const pageH = Math.floor(availH / 2) - 10;
    [document.getElementById('left-page'), document.getElementById('right-page'),
     document.getElementById('flip-page')].forEach(p => {
      if (p) { p.style.width = pageW + 'px'; p.style.height = pageH + 'px'; }
    });
    flipbook.style.width = pageW + 'px';

    // Stack shadows
    document.querySelectorAll('.page-shadow').forEach(s => s.style.width = pageW + 'px');
  } else {
    const ratio = 0.65;
    let pageH = Math.min(availH - 40, 680);
    let pageW = Math.floor(pageH * ratio);
    if (pageW * 2 + 18 > availW - 40) {
      pageW = Math.floor((availW - 58) / 2);
      pageH = Math.floor(pageW / ratio);
    }

    [document.getElementById('left-page'), document.getElementById('right-page'),
     document.getElementById('flip-page')].forEach(p => {
      if (p) { p.style.width = pageW + 'px'; p.style.height = pageH + 'px'; }
    });
    flipbook.style.width = (pageW * 2 + 18) + 'px';
    flipbook.style.height = pageH + 'px';
    flipbook.style.alignItems = 'stretch';

    document.querySelectorAll('.page-shadow').forEach(s => {
      s.style.width = (pageW + 2) + 'px';
      s.style.height = pageH + 'px';
    });

    const flipP = document.getElementById('flip-page');
    if (flipP) {
      flipP.style.left = pageW + 'px';
      flipP.style.top = '0';
      flipP.style.bottom = '0';
      flipP.style.height = pageH + 'px';
    }
  }
}

// ─── RENDER SPREAD ────────────────────────────────────────
function renderSpread() {
  const e = state.entries[state.currentIdx];
  const pageNum = state.currentIdx * 2;

  // Left page: previous entry's right side OR empty left side of first entry
  const leftContent = document.getElementById('left-content');
  const rightContent = document.getElementById('right-content');

  leftContent.innerHTML = buildLeftPage(e, pageNum + 1);
  rightContent.innerHTML = buildRightPage(e, pageNum + 2);

  // Wire up events
  wireLeftPage(e);
  wireRightPage(e);

  // Page numbers
  document.getElementById('left-pgnum').textContent = pageNum + 1;
  document.getElementById('right-pgnum').textContent = pageNum + 2;

  // Nav state
  document.getElementById('btn-prev').disabled = state.currentIdx === 0;
  document.getElementById('btn-next').disabled = state.currentIdx === state.entries.length - 1;

  const navDate = document.getElementById('nav-date');
  navDate.textContent = formatDateShort(e.date);
  document.getElementById('nav-count').textContent = `Entry ${state.currentIdx + 1} of ${state.entries.length}`;

  renderSidebar();
}

function buildLeftPage(e, pgNum) {
  const bookmarkClass = e.bookmarked ? 'starred' : '';
  return `
    <span class="page-bookmark ${bookmarkClass}" onclick="toggleBookmark()">★</span>
    <span class="entry-date">${formatDate(e.date)}</span>
    <div class="entry-day">Reflection & Gratitude</div>

    <div class="section-head">✦ Reflection</div>
    <textarea class="diary-textarea" id="ta-reflection" rows="5"
      placeholder="What's on your mind today…"
      oninput="autoResize(this); scheduleSave()">${esc(e.reflection)}</textarea>

    <div class="section-head">✦ Gratitude</div>
    <div id="gratitude-container">
      ${(e.gratitude||['','','']).map((g,i) => `
        <div class="gratitude-row">
          <span class="g-bullet">•</span>
          <input class="g-input" type="text" data-idx="${i}"
            placeholder="I'm grateful for…"
            value="${esc(g)}"
            oninput="scheduleSave()" />
        </div>`).join('')}
    </div>
  `;
}

function buildRightPage(e, pgNum) {
  const goals = e.goals || [{text:'',done:false},{text:'',done:false},{text:'',done:false}];
  return `
    <span class="entry-date">${formatDate(e.date)}</span>
    <div class="entry-day">Goals & Mind Dump</div>

    <div class="section-head">✦ Goal Check-In</div>
    <div id="goals-container">
      ${goals.map((g,i) => `
        <div class="goal-row">
          <div class="goal-check ${g.done ? 'done' : ''}" data-idx="${i}" onclick="toggleGoal(${i})"></div>
          <input class="goal-input ${g.done ? 'done' : ''}" type="text" data-idx="${i}"
            placeholder="A goal for today…"
            value="${esc(g.text)}"
            oninput="scheduleSave()" />
        </div>`).join('')}
    </div>

    <div class="section-head">✦ Mind Dump</div>
    <textarea class="diary-textarea" id="ta-minddump" rows="7"
      placeholder="Free write… let it all flow out…"
      oninput="autoResize(this); scheduleSave()">${esc(e.minddump)}</textarea>
  `;
}

function wireLeftPage(e) {
  setTimeout(() => {
    const ta = document.getElementById('ta-reflection');
    if (ta) autoResize(ta);
  }, 30);
}

function wireRightPage(e) {
  setTimeout(() => {
    const ta = document.getElementById('ta-minddump');
    if (ta) autoResize(ta);
  }, 30);
}

function esc(s) {
  return (s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = (el.scrollHeight) + 'px';
}

// ─── SAVE ────────────────────────────────────────────────
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveCurrentEntry, 600);
}

function saveCurrentEntry() {
  const e = state.entries[state.currentIdx];
  if (!e) return;

  const reflTA = document.getElementById('ta-reflection');
  if (reflTA) e.reflection = reflTA.value;

  const dumpTA = document.getElementById('ta-minddump');
  if (dumpTA) e.minddump = dumpTA.value;

  // Gratitude
  document.querySelectorAll('.g-input').forEach(inp => {
    const i = parseInt(inp.dataset.idx);
    if (!e.gratitude) e.gratitude = ['','',''];
    e.gratitude[i] = inp.value;
  });

  // Goals text
  document.querySelectorAll('.goal-input').forEach(inp => {
    const i = parseInt(inp.dataset.idx);
    if (!e.goals[i]) e.goals[i] = { text:'', done: false };
    e.goals[i].text = inp.value;
  });

  persistEntries();
  showToast();
  renderSidebar();
}

function showToast() {
  const t = document.getElementById('save-toast');
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 1400);
}

// ─── GOAL TOGGLE ─────────────────────────────────────────
function toggleGoal(i) {
  saveCurrentEntry();
  const e = state.entries[state.currentIdx];
  if (!e.goals[i]) e.goals[i] = { text:'', done: false };
  e.goals[i].done = !e.goals[i].done;
  persistEntries();

  // Re-render just the goal check and input without full re-render
  const checks = document.querySelectorAll('.goal-check');
  const inputs = document.querySelectorAll('.goal-input');
  if (checks[i]) checks[i].classList.toggle('done', e.goals[i].done);
  if (inputs[i]) inputs[i].classList.toggle('done', e.goals[i].done);
}

// ─── BOOKMARK ────────────────────────────────────────────
function toggleBookmark() {
  const e = state.entries[state.currentIdx];
  e.bookmarked = !e.bookmarked;
  persistEntries();
  const star = document.querySelector('.page-bookmark');
  if (star) star.classList.toggle('starred', e.bookmarked);
  renderSidebar();
}

// ─── PAGE FLIP ANIMATION ──────────────────────────────────
function nextPage() {
  if (state.isAnimating || state.currentIdx >= state.entries.length - 1) return;
  saveCurrentEntry();
  doFlip('forward');
}

function prevPage() {
  if (state.isAnimating || state.currentIdx <= 0) return;
  saveCurrentEntry();
  doFlip('backward');
}

function doFlip(direction) {
  state.isAnimating = true;
  const flipPage = document.getElementById('flip-page');
  const flipFront = document.getElementById('flip-front');
  const flipBack = document.getElementById('flip-back');
  const isMobile = window.innerWidth <= 768;

  const currentE = state.entries[state.currentIdx];
  const targetIdx = direction === 'forward' ? state.currentIdx + 1 : state.currentIdx - 1;
  const targetE = state.entries[targetIdx];

  const currentPg = state.currentIdx * 2;
  const targetPg = targetIdx * 2;

  if (direction === 'forward') {
    // Front of flip = current right page, back = next left page
    flipFront.innerHTML = buildRightPage(currentE, currentPg + 2);
    flipBack.innerHTML = buildLeftPage(targetE, targetPg + 1);
  } else {
    // Front of flip (showing) = prev right page from target, back = current left
    flipFront.innerHTML = buildRightPage(targetE, targetPg + 2);
    flipBack.innerHTML = buildLeftPage(currentE, currentPg + 1);
  }

  // Position the flip page
  if (!isMobile) {
    const leftPage = document.getElementById('left-page');
    const pw = leftPage.offsetWidth;
    flipPage.style.left = pw + 'px';
  }

  flipPage.classList.add('active');
  flipPage.classList.remove('flipping-forward', 'flipping-back');

  // Trigger reflow
  void flipPage.offsetWidth;

  const animClass = direction === 'forward' ? 'flipping-forward' : 'flipping-back';
  flipPage.classList.add(animClass);

  const duration = 620;
  const midpoint = duration / 2;

  // At midpoint, swap underlying pages
  setTimeout(() => {
    state.currentIdx = targetIdx;
    renderSpread();
  }, midpoint);

  setTimeout(() => {
    flipPage.classList.remove('active', 'flipping-forward', 'flipping-back');
    state.isAnimating = false;
  }, duration);
}

// ─── NEW ENTRY ───────────────────────────────────────────
function addNewEntry() {
  saveCurrentEntry();
  const last = state.entries[state.entries.length - 1];
  const nextDate = nextDateStr(last.date);
  state.entries.push(newEntry(nextDate));
  persistEntries();

  // Animate to new entry
  state.currentIdx = state.entries.length - 2; // reset so flip works
  nextPage();

  toggleSidebar();
  if (document.getElementById('sidebar').classList.contains('open')) {
    toggleSidebar();
  }
}

// ─── SIDEBAR ─────────────────────────────────────────────
function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sidebar-overlay');
  const isOpen = sb.classList.contains('open');
  sb.classList.toggle('open', !isOpen);
  ov.classList.toggle('show', !isOpen);
  if (!isOpen) renderSidebar();
}

function renderSidebar() {
  const query = (document.getElementById('search-input')?.value || '').toLowerCase();
  const list = document.getElementById('entry-list');
  if (!list) return;

  list.innerHTML = '';

  const reversed = [...state.entries].reverse();
  reversed.forEach((e, ri) => {
    const i = state.entries.length - 1 - ri;
    const preview = e.reflection || e.minddump || '(empty page)';
    if (query && !formatDate(e.date).toLowerCase().includes(query) && !preview.toLowerCase().includes(query)) return;

    const card = document.createElement('div');
    card.className = 'entry-card' + (i === state.currentIdx ? ' active' : '');

    card.innerHTML = `
      <div class="ec-top">
        <span class="ec-date">${formatDateShort(e.date)}</span>
        <span class="ec-star ${e.bookmarked ? 'on' : ''}" data-idx="${i}" onclick="sbBookmark(event,${i})">★</span>
      </div>
      <div class="ec-preview">${preview.slice(0,55)}…</div>
    `;

    card.onclick = () => jumpToEntry(i);
    list.appendChild(card);
  });
}

function sbBookmark(ev, i) {
  ev.stopPropagation();
  state.entries[i].bookmarked = !state.entries[i].bookmarked;
  persistEntries();
  renderSidebar();
  if (i === state.currentIdx) {
    const star = document.querySelector('.page-bookmark');
    if (star) star.classList.toggle('starred', state.entries[i].bookmarked);
  }
}

function jumpToEntry(i) {
  if (i === state.currentIdx) { toggleSidebar(); return; }
  saveCurrentEntry();
  const wasAnimating = state.isAnimating;
  state.isAnimating = false;

  const diff = i - state.currentIdx;
  const dir = diff > 0 ? 'forward' : 'backward';
  const steps = Math.abs(diff);

  toggleSidebar();

  // For single step use animation; multi-step jump directly
  if (steps === 1) {
    state.currentIdx = i - (dir === 'forward' ? 1 : -1);
    doFlip(dir);
  } else {
    state.currentIdx = i;
    renderSpread();
  }
}

// ─── THEME ───────────────────────────────────────────────
function toggleTheme() {
  document.body.classList.toggle('night-mode');
  const isNight = document.body.classList.contains('night-mode');
  document.getElementById('theme-icon').textContent = isNight ? '☀' : '☽';
  document.getElementById('theme-btn').title = isNight ? 'Day mode' : 'Night mode';
  localStorage.setItem('mindtrack_theme', isNight ? 'night' : 'day');
}

// ─── KEYBOARD NAVIGATION ─────────────────────────────────
document.addEventListener('keydown', e => {
  if (document.getElementById('app-screen').classList.contains('hidden')) return;
  const tag = document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  if (e.key === 'ArrowRight' || e.key === 'PageDown') nextPage();
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') prevPage();
  if (e.key === 'n' || e.key === 'N') addNewEntry();
});

// ─── FLIP CORNER CLICK ───────────────────────────────────
document.getElementById('flip-corner').addEventListener('click', () => nextPage());

// ─── INIT ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('cover-year').textContent = new Date().getFullYear();

  // Restore theme
  const savedTheme = localStorage.getItem('mindtrack_theme');
  if (savedTheme === 'night') {
    document.body.classList.add('night-mode');
    document.getElementById('theme-icon').textContent = '☀';
  }

  // Enter on login
  document.getElementById('login-pass').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  document.getElementById('login-user').addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
  document.getElementById('signup-pass').addEventListener('keydown', e => { if (e.key === 'Enter') doSignup(); });

  // Auto-save on blur
  document.addEventListener('focusout', e => {
    if (e.target.matches('.diary-textarea, .g-input, .goal-input')) {
      clearTimeout(saveTimer);
      saveCurrentEntry();
    }
  });

  // Quick save notice that app started
  console.log('MIND-TRACK loaded ✦');
});
