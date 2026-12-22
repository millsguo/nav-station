import { spawn } from 'node:child_process';
import fs from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9336;
const URL = 'file:///Users/millsguo/WebstormProjects/nav-station/index.html';
const PROFILE = '/tmp/nav-visit-fix-profile';
fs.rmSync(PROFILE, { recursive: true, force: true });

const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--window-size=1280,900', URL], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getTarget() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json());
      const page = list.find((t) => t.type === 'page' && t.url.startsWith('file://'));
      if (page) return page;
    } catch { /* retry */ }
    await sleep(200);
  }
  throw new Error('target not found');
}

const target = await getTarget();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let msgId = 0;
const pending = new Map();
const events = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  else if (msg.method) events.push(msg);
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++msgId;
  pending.set(id, (msg) => (msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const evalJS = async (expression, awaitPromise = true) => {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description);
  return res.result?.value;
};
const shot = async (name) => {
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(`/tmp/${name}.png`, Buffer.from(data, 'base64'));
};
const readCounter = () => evalJS(`(() => ({
  footer: document.getElementById('visitText').textContent,
  source: document.getElementById('visitCounter').dataset.source,
  badge: document.getElementById('visitBadgeText').textContent,
  badgeSource: document.getElementById('visitBadge').dataset.source,
  badgeVisible: (() => { const r = document.getElementById('visitBadge').getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= 0; })(),
  local: localStorage.getItem('nav-station:local-visits'),
}))()`, false);

const results = [];
const check = (name, pass, detail) => results.push({ name, pass: !!pass, detail });

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await sleep(2500);

/* 1. 在线：顶部徽标 + 底部文案同步显示全局计数 */
const online1 = await readCounter();
const apiVal = await fetch('https://abacus.jasoncameron.dev/get/millsguo-nav-station/visits').then((r) => r.json()).then((d) => d.value);
const badgeNum = Number(online1.badge.replace(/[^\d]/g, ''));
const footerNum = Number(online1.footer.replace(/[^\d]/g, ''));
check('在线：顶部徽标与底部文案同步显示全局计数且数值与 API 一致',
  online1.source === 'global' && online1.badgeSource === 'global' && online1.badgeVisible &&
  online1.footer === `本站累计访问 ${apiVal.toLocaleString('zh-CN')} 次` && badgeNum === apiVal && footerNum === apiVal,
  JSON.stringify({ ...online1, apiVal }));

await shot('nav-visit-fixed-online');

/* 2. 立即显示：页面刚加载（远程尚未返回时）就已有本机数字 */
await send('Network.setBlockedURLs', { urls: ['*abacus.jasoncameron.dev*'] });
await send('Page.reload');
await sleep(300);
const early = await readCounter();
check('远程未返回时也不空白：立即显示本机计数', early.badge !== '--' && early.footer.startsWith('本机访问') && early.source === 'local', JSON.stringify(early));

await sleep(800);
const fallback = await readCounter();
check('远程被阻断：徽标与底部均显示本机访问计数', fallback.source === 'local' && fallback.badgeSource === 'local' && /^\d+$/.test(fallback.badge) && /^本机访问 [\d,]+ 次$/.test(fallback.footer), JSON.stringify(fallback));

await shot('nav-visit-fixed-fallback');

/* 3. 远程请求挂起（不响应）：硬超时后仍保持本机计数，不报错 */
await send('Network.setBlockedURLs', { urls: [] });
await send('Fetch.enable', { patterns: [{ urlPattern: '*abacus.jasoncameron.dev*' }] });
await send('Page.reload');
await sleep(5200); // 超过第一次 4s 超时
const hanging = await readCounter();
const errs = events.filter((e) => e.method === 'Runtime.exceptionThrown');
check('远程请求挂起：超时后正常显示本机计数且无未捕获异常',
  hanging.source === 'local' && /^本机访问 [\d,]+ 次$/.test(hanging.footer) && errs.length === 0,
  JSON.stringify({ hanging, exceptions: errs.length }));

await send('Fetch.disable');

/* 4. 恢复网络后刷新可回到全局计数 */
await send('Page.reload');
await sleep(2500);
const online2 = await readCounter();
check('恢复网络后刷新重新显示全局计数', online2.source === 'global' && /^本站累计访问 [\d,]+ 次$/.test(online2.footer), JSON.stringify(online2));

ws.close();
chrome.kill();

const failed = results.filter((r) => !r.pass);
console.log('\n===== 访问量显示修复验证 =====');
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'} | ${r.name}${r.pass ? '' : '\n     -> ' + r.detail}`);
console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length} 项，失败 ${failed.length} 项`);
process.exit(failed.length ? 1 : 0);
