/* =========================================================
 * 影伴导航 - 交互脚本
 * 站点 / 搜索引擎 / AI 助手均可在下方配置区直接修改
 * ========================================================= */

/* ---------------- 配置区 ---------------- */

// 搜索引擎：queryUrl 中的 {q} 会被替换为关键词
const SEARCH_ENGINES = [
  { id: 'baidu', name: '百度', short: '百', type: 'search', queryUrl: 'https://www.baidu.com/s?wd={q}', gradient: 'linear-gradient(135deg,#2932e1,#4e6ef2)' },
  { id: 'bing', name: '必应', short: 'B', type: 'search', queryUrl: 'https://cn.bing.com/search?q={q}', gradient: 'linear-gradient(135deg,#0f9d9a,#2bb8a8)' },
  { id: 'google', name: 'Google', short: 'G', type: 'search', queryUrl: 'https://www.google.com/search?q={q}', gradient: 'linear-gradient(135deg,#4285f4,#7aa7ff)' },
  { id: 'sogou', name: '搜狗', short: '搜', type: 'search', queryUrl: 'https://www.sogou.com/web?query={q}', gradient: 'linear-gradient(135deg,#ff7a00,#ff9d3c)' },
  { id: 'so', name: '360 搜索', short: '3', type: 'search', queryUrl: 'https://www.so.com/s?q={q}', gradient: 'linear-gradient(135deg,#16a34a,#34c46a)' },
  { id: 'ddg', name: 'DuckDuckGo', short: 'D', type: 'search', queryUrl: 'https://duckduckgo.com/?q={q}', gradient: 'linear-gradient(135deg,#de5833,#ff8a5c)' },
];

// AI 助手：带 queryUrl 的直接携带问题打开；否则复制问题后打开对话页，粘贴即可提问
const AI_ENGINES = [
  { id: 'deepseek', name: 'DeepSeek', short: 'DS', type: 'ai', base: 'https://chat.deepseek.com/', gradient: 'linear-gradient(135deg,#4d6bfe,#7c8dff)' },
  { id: 'kimi', name: 'Kimi', short: 'K', type: 'ai', base: 'https://www.kimi.com/', gradient: 'linear-gradient(135deg,#1f2430,#4b5563)' },
  { id: 'doubao', name: '豆包', short: '豆', type: 'ai', base: 'https://www.doubao.com/chat/', gradient: 'linear-gradient(135deg,#2563eb,#60a5fa)' },
  { id: 'tongyi', name: '通义千问', short: '通', type: 'ai', base: 'https://www.tongyi.com/', gradient: 'linear-gradient(135deg,#615ced,#9b8cff)' },
  { id: 'yuanbao', name: '腾讯元宝', short: '元', type: 'ai', base: 'https://yuanbao.tencent.com/chat/', gradient: 'linear-gradient(135deg,#0ea5e9,#38bdf8)' },
  { id: 'metaso', name: '秘塔 AI 搜索', short: '秘', type: 'ai', queryUrl: 'https://metaso.cn/?q={q}', gradient: 'linear-gradient(135deg,#0f766e,#2dd4bf)' },
  { id: 'chatgpt', name: 'ChatGPT', short: 'G', type: 'ai', queryUrl: 'https://chatgpt.com/?q={q}', gradient: 'linear-gradient(135deg,#10a37f,#34d399)' },
  { id: 'claude', name: 'Claude', short: 'C', type: 'ai', queryUrl: 'https://claude.ai/new?q={q}', gradient: 'linear-gradient(135deg,#d97757,#f0a98a)' },
  { id: 'gemini', name: 'Gemini', short: 'Ge', type: 'ai', base: 'https://gemini.google.com/app', gradient: 'linear-gradient(135deg,#4285f4,#9b72cb)' },
];

// 精选站点
const SITES = [
  {
    name: '云店易',
    domain: 'www.yundianyi.com',
    url: 'https://www.yundianyi.com',
    short: '云',
    gradient: 'linear-gradient(135deg,#ff7a45,#ff4d4f)',
    shadow: 'rgba(255,96,72,0.32)',
    glow: 'rgba(255,96,72,0.14)',
  },
  {
    name: '企信盟',
    domain: 'www.qixinmeng.cn',
    url: 'https://www.qixinmeng.cn',
    short: '企',
    gradient: 'linear-gradient(135deg,#2f7bff,#5b9dff)',
    shadow: 'rgba(47,123,255,0.32)',
    glow: 'rgba(47,123,255,0.14)',
  },
  {
    name: '知错鸟',
    domain: 'www.zhicuoniao.com',
    url: 'https://www.zhicuoniao.com',
    short: '知',
    gradient: 'linear-gradient(135deg,#12b886,#38d9a9)',
    shadow: 'rgba(18,184,134,0.3)',
    glow: 'rgba(18,184,134,0.14)',
  },
  {
    name: '泰然守护',
    domain: 'www.silverhaven.cn',
    url: 'https://www.silverhaven.cn',
    short: '泰',
    gradient: 'linear-gradient(135deg,#7c5cff,#5b8cff)',
    shadow: 'rgba(124,92,255,0.32)',
    glow: 'rgba(124,92,255,0.14)',
  },
];

const ENGINE_GROUPS = [
  { title: '搜索引擎', items: SEARCH_ENGINES },
  { title: 'AI 助手', items: AI_ENGINES },
];

const ALL_ENGINES = [...SEARCH_ENGINES, ...AI_ENGINES];

const STORAGE_KEYS = {
  theme: 'nav-station:theme',
  engine: 'nav-station:engine',
  recent: 'nav-station:recent',
  localVisits: 'nav-station:local-visits',
};

// 访问统计：优先使用 Abacus 公共计数器（全局 PV），失败时自动降级为本地计数
const VISIT_COUNTER = {
  apiBase: 'https://abacus.jasoncameron.dev',
  namespace: 'millsguo-nav-station',
  key: 'visits',
  timeout: 4000,
  retryDelay: 1200,
};

const MAX_RECENT = 8;

/* ---------------- 状态 ---------------- */

const state = {
  theme: 'light',
  engineId: SEARCH_ENGINES[0].id,
  recent: [],
  panelOpen: false,
  activeIndex: -1,
};

/* ---------------- DOM 引用 ---------------- */

const $ = (id) => document.getElementById(id);

const els = {
  html: document.documentElement,
  dateText: $('dateText'),
  greeting: $('greeting'),
  form: $('searchForm'),
  engineButton: $('engineButton'),
  engineBadge: $('engineBadge'),
  engineName: $('engineName'),
  input: $('searchInput'),
  submitLabel: $('submitLabel'),
  panel: $('enginePanel'),
  recentWrap: $('recentWrap'),
  recentList: $('recentList'),
  recentClear: $('recentClear'),
  siteGrid: $('siteGrid'),
  siteCount: $('siteCount'),
  themeToggle: $('themeToggle'),
  toast: $('toast'),
  visitCounter: $('visitCounter'),
  visitText: $('visitText'),
  visitBadge: $('visitBadge'),
  visitBadgeText: $('visitBadgeText'),
};

/* ---------------- 工具函数 ---------------- */

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 隐私模式等场景下忽略存储失败 */
  }
}

let toastTimer = null;
function showToast(message, duration = 2600) {
  els.toast.textContent = message;
  els.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('is-visible');
  }, duration);
}

function getEngine(id) {
  return ALL_ENGINES.find((item) => item.id === id) || SEARCH_ENGINES[0];
}

function applyBadgeStyle(el, engine) {
  el.textContent = engine.short;
  el.style.background = engine.gradient;
  el.style.fontSize = engine.short.length > 1 ? '11px' : '';
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* 降级到 execCommand */
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/* ---------------- 主题 ---------------- */

function setTheme(theme, persist = true) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  els.html.setAttribute('data-theme', state.theme);
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEYS.theme, state.theme);
    } catch {
      /* ignore */
    }
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEYS.theme);
  } catch {
    /* ignore */
  }
  if (saved !== 'light' && saved !== 'dark') {
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    saved = prefersDark ? 'dark' : 'light';
  }
  setTheme(saved, false);
}

/* ---------------- 时间问候 ---------------- */

function initClock() {
  const now = new Date();
  const hour = now.getHours();
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  els.dateText.textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 · ${weekdays[now.getDay()]}`;

  let text = '晚上好，今天想看点什么？';
  if (hour < 5) text = '夜深了，注意休息。';
  else if (hour < 9) text = '早上好，开启元气满满的一天。';
  else if (hour < 12) text = '上午好，有什么可以帮你？';
  else if (hour < 14) text = '中午好，记得小憩片刻。';
  else if (hour < 18) text = '下午好，继续专注当下。';
  else if (hour < 23) text = '晚上好，今天想看点什么？';

  els.greeting.textContent = '';
  const accentPart = text.includes('，') ? text.split('，')[0] + '，' : text;
  const rest = text.slice(accentPart.length);

  const accent = document.createElement('span');
  accent.className = 'accent';
  accent.textContent = accentPart;
  els.greeting.appendChild(accent);
  els.greeting.appendChild(document.createTextNode(rest));
}

/* ---------------- 引擎选择 ---------------- */

function updateEngineUI() {
  const engine = getEngine(state.engineId);
  applyBadgeStyle(els.engineBadge, engine);
  els.engineName.textContent = engine.name;
  els.submitLabel.textContent = engine.type === 'ai' ? '提问' : '搜索';
  els.input.placeholder =
    engine.type === 'ai' ? `向 ${engine.name} 提问，回车直达` : '输入关键词，回车即可搜索';
  els.input.setAttribute('aria-label', `${engine.name} 搜索框`);
}

function selectEngine(id, persist = true) {
  state.engineId = getEngine(id).id;
  updateEngineUI();
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEYS.engine, state.engineId);
    } catch {
      /* ignore */
    }
  }
  updatePanelSelection();
}

function renderEnginePanel() {
  els.panel.textContent = '';
  state.activeIndex = -1;

  ENGINE_GROUPS.forEach((group) => {
    const groupEl = document.createElement('div');
    groupEl.className = 'panel-group';

    const titleEl = document.createElement('p');
    titleEl.className = 'panel-group-title';
    titleEl.textContent = group.title;
    groupEl.appendChild(titleEl);

    const gridEl = document.createElement('div');
    gridEl.className = 'panel-grid';

    group.items.forEach((engine) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'panel-item';
      item.dataset.engineId = engine.id;
      item.setAttribute('role', 'option');

      const badge = document.createElement('span');
      badge.className = 'engine-badge';
      applyBadgeStyle(badge, engine);

      const name = document.createElement('span');
      name.className = 'panel-item-name';
      name.textContent = engine.name;

      const check = document.createElement('span');
      check.className = 'panel-item-check';
      check.innerHTML =
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

      item.append(badge, name, check);
      item.addEventListener('click', () => {
        selectEngine(engine.id);
        closePanel();
        els.input.focus();
      });
      gridEl.appendChild(item);
    });

    groupEl.appendChild(gridEl);
    els.panel.appendChild(groupEl);
  });

  updatePanelSelection();
}

function getPanelItems() {
  return Array.from(els.panel.querySelectorAll('.panel-item'));
}

function updatePanelSelection() {
  getPanelItems().forEach((item) => {
    const selected = item.dataset.engineId === state.engineId;
    item.classList.toggle('is-selected', selected);
    item.setAttribute('aria-selected', String(selected));
  });
}

function setActiveItem(index) {
  const items = getPanelItems();
  if (!items.length) return;
  state.activeIndex = (index + items.length) % items.length;
  items.forEach((item, i) => item.classList.toggle('is-active', i === state.activeIndex));
  items[state.activeIndex].scrollIntoView({ block: 'nearest' });
}

function openPanel() {
  if (state.panelOpen) return;
  state.panelOpen = true;
  els.panel.hidden = false;
  els.engineButton.setAttribute('aria-expanded', 'true');
  const items = getPanelItems();
  const selectedIndex = items.findIndex((item) => item.dataset.engineId === state.engineId);
  setActiveItem(selectedIndex >= 0 ? selectedIndex : 0);
}

function closePanel() {
  if (!state.panelOpen) return;
  state.panelOpen = false;
  els.panel.hidden = true;
  els.engineButton.setAttribute('aria-expanded', 'false');
  getPanelItems().forEach((item) => item.classList.remove('is-active'));
  state.activeIndex = -1;
}

/* ---------------- 最近搜索 ---------------- */

function loadRecent() {
  const saved = loadJSON(STORAGE_KEYS.recent, []);
  if (!Array.isArray(saved)) return [];
  return saved
    .filter((item) => item && typeof item.q === 'string' && item.q.trim())
    .slice(0, MAX_RECENT)
    .map((item) => ({ q: item.q, engineId: getEngine(item.engineId).id }));
}

function saveRecent() {
  saveJSON(STORAGE_KEYS.recent, state.recent);
}

function addRecent(q, engineId) {
  state.recent = state.recent.filter((item) => !(item.q === q && item.engineId === engineId));
  state.recent.unshift({ q, engineId });
  state.recent = state.recent.slice(0, MAX_RECENT);
  saveRecent();
  renderRecent();
}

function renderRecent() {
  els.recentList.textContent = '';
  if (!state.recent.length) {
    els.recentWrap.hidden = true;
    return;
  }
  els.recentWrap.hidden = false;

  state.recent.forEach((item) => {
    const engine = getEngine(item.engineId);
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'recent-chip';
    chip.textContent = item.q;
    chip.title = `${engine.name} · ${item.q}`;
    chip.addEventListener('click', () => {
      executeSearch(item.q, engine);
      els.input.focus();
    });
    els.recentList.appendChild(chip);
  });
}

/* ---------------- 搜索执行 ---------------- */

function openInNewTab(url) {
  window.open(url, '_blank', 'noopener,noreferrer');
}

async function executeSearch(query, engine) {
  const q = query.trim();
  if (!q) {
    els.input.focus();
    return;
  }

  addRecent(q, engine.id);

  if (engine.queryUrl) {
    openInNewTab(engine.queryUrl.replace('{q}', encodeURIComponent(q)));
    return;
  }

  // 不支持 URL 传参的 AI 助手：先同步打开对话页（避免被弹窗拦截），再复制问题
  openInNewTab(engine.base);
  const copied = await copyText(q);
  showToast(
    copied
      ? `问题已复制，在 ${engine.name} 中粘贴发送即可`
      : `已打开 ${engine.name}，请在输入框粘贴你的问题`
  );
}

function handleSubmit() {
  const engine = getEngine(state.engineId);
  const query = els.input.value;
  if (!query.trim()) {
    els.input.focus();
    showToast('请先输入搜索内容');
    return;
  }
  executeSearch(query, engine);
}

/* ---------------- 访问统计 ---------------- */

function bumpLocalVisits() {
  let count = 1;
  try {
    const saved = Number(localStorage.getItem(STORAGE_KEYS.localVisits));
    count = Number.isFinite(saved) && saved > 0 ? Math.floor(saved) + 1 : 1;
    localStorage.setItem(STORAGE_KEYS.localVisits, String(count));
  } catch {
    /* 隐私模式等场景下无法存储，仅显示当前一次 */
  }
  return count;
}

function renderVisitCount(count, isGlobal) {
  const formatted = Number(count).toLocaleString('zh-CN');
  const label = isGlobal ? `本站累计访问 ${formatted} 次` : `本机访问 ${formatted} 次`;
  const tip = isGlobal
    ? '站点级访问计数（由 Abacus 公共计数服务提供）'
    : '当前为本机计数（远程计数服务不可用时的本地兜底）';

  if (els.visitText && els.visitCounter) {
    els.visitText.textContent = label;
    els.visitCounter.dataset.source = isGlobal ? 'global' : 'local';
    els.visitCounter.title = tip;
  }
  if (els.visitBadge && els.visitBadgeText) {
    els.visitBadgeText.textContent = formatted;
    els.visitBadge.dataset.source = isGlobal ? 'global' : 'local';
    els.visitBadge.title = `${label} · ${tip}`;
    els.visitBadge.setAttribute('aria-label', label);
  }
}

// 带硬超时的 fetch：即使浏览器未及时响应 abort，也保证在 timeout 内结束
function fetchJSONWithTimeout(url, timeout) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const finish = (fn, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(value);
    };
    const timer = setTimeout(() => {
      if (controller) controller.abort();
      finish(reject, new Error('Request timeout'));
    }, timeout);

    fetch(url, {
      signal: controller ? controller.signal : undefined,
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => finish(resolve, data))
      .catch((err) => finish(reject, err));
  });
}

async function requestGlobalHit() {
  const { apiBase, namespace, key } = VISIT_COUNTER;
  const url = `${apiBase}/hit/${encodeURIComponent(namespace)}/${encodeURIComponent(key)}?t=${Date.now()}`;
  const data = await fetchJSONWithTimeout(url, VISIT_COUNTER.timeout);
  if (!data || typeof data.value !== 'number' || !Number.isFinite(data.value)) {
    throw new Error('Invalid counter payload');
  }
  return data.value;
}

async function initVisitCounter() {
  const localCount = bumpLocalVisits();
  renderVisitCount(localCount, false);

  if (typeof fetch !== 'function') return;

  // 远程失败时静默重试一次，成功则切换为全局计数，否则保持本机计数
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const value = await requestGlobalHit();
      renderVisitCount(value, true);
      return;
    } catch {
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, VISIT_COUNTER.retryDelay));
      }
    }
  }
}

/* ---------------- 精选站点渲染 ---------------- */

function renderSites() {
  els.siteGrid.textContent = '';
  els.siteCount.textContent = `共 ${SITES.length} 个站点`;

  SITES.forEach((site) => {
    const card = document.createElement('a');
    card.className = 'site-card';
    card.href = site.url;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';
    card.style.setProperty('--avatar-bg', site.gradient);
    card.style.setProperty('--avatar-shadow', site.shadow);
    card.style.setProperty('--card-glow', site.glow);
    card.setAttribute('aria-label', `${site.name} - ${site.domain}（新窗口打开）`);

    const avatar = document.createElement('span');
    avatar.className = 'site-avatar';
    avatar.textContent = site.short;

    const info = document.createElement('span');
    info.className = 'site-info';
    const name = document.createElement('p');
    name.className = 'site-name';
    name.textContent = site.name;
    const domain = document.createElement('p');
    domain.className = 'site-domain';
    domain.textContent = site.domain;
    info.append(name, domain);

    const arrow = document.createElement('span');
    arrow.className = 'site-arrow';
    arrow.innerHTML =
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7"></line><polyline points="8 7 17 7 17 16"></polyline></svg>';

    card.append(avatar, info, arrow);
    els.siteGrid.appendChild(card);
  });
}

/* ---------------- 事件绑定 ---------------- */

function bindEvents() {
  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    handleSubmit();
  });

  els.engineButton.addEventListener('click', () => {
    if (state.panelOpen) closePanel();
    else openPanel();
  });

  els.engineButton.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!state.panelOpen) openPanel();
      setActiveItem(state.activeIndex + (event.key === 'ArrowDown' ? 1 : -1));
    }
  });

  els.input.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (!state.panelOpen) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveItem(state.activeIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveItem(state.activeIndex - 1);
    } else if (event.key === 'Enter' && state.activeIndex >= 0) {
      const active = getPanelItems()[state.activeIndex];
      if (active) {
        event.preventDefault();
        selectEngine(active.dataset.engineId);
        closePanel();
        els.input.focus();
      }
    }
  });

  document.addEventListener('click', (event) => {
    if (!state.panelOpen) return;
    if (!els.form.contains(event.target)) closePanel();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.panelOpen) {
      closePanel();
      els.input.focus();
      return;
    }

    const target = event.target;
    const isTyping =
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

    if ((event.key === '/' && !isTyping) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')) {
      event.preventDefault();
      els.input.focus();
      els.input.select();
    }
  });

  els.themeToggle.addEventListener('click', () => {
    setTheme(state.theme === 'dark' ? 'light' : 'dark');
  });

  els.recentClear.addEventListener('click', () => {
    state.recent = [];
    saveRecent();
    renderRecent();
    showToast('已清空最近搜索');
  });
}

/* ---------------- 初始化 ---------------- */

function init() {
  initTheme();
  initClock();

  // 恢复上次选择的引擎
  let savedEngine = null;
  try {
    savedEngine = localStorage.getItem(STORAGE_KEYS.engine);
  } catch {
    /* ignore */
  }
  state.engineId = getEngine(savedEngine || SEARCH_ENGINES[0].id).id;

  state.recent = loadRecent();
  renderEnginePanel();
  updateEngineUI();
  renderRecent();
  renderSites();
  bindEvents();

  els.input.focus({ preventScroll: true });
  initVisitCounter();
}

init();
