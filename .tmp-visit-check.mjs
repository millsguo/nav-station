import { spawn } from 'node:child_process';
import fs from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9335;
const URL = 'file:///Users/millsguo/WebstormProjects/nav-station/index.html';
const PROFILE = '/tmp/nav-visit-profile';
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
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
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
  text: document.getElementById('visitText').textContent,
  source: document.getElementById('visitCounter').dataset.source,
  title: document.getElementById('visitCounter').title,
  local: localStorage.getItem('nav-station:local-visits'),
}))()`, false);

const results = [];
const check = (name, pass, detail) => results.push({ name, pass: !!pass, detail });

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await sleep(2500);

/* 1. 在线模式：全局计数 */
const online1 = await readCounter();
check('在线模式：调用 Abacus 全局计数并展示', online1.source === 'global' && /^本站累计访问 [\d,]+ 次$/.test(online1.text), JSON.stringify(online1));

// 直接从 API 读取比对数值
const apiVal = await fetch('https://abacus.jasoncameron.dev/get/millsguo-nav-station/visits').then((r) => r.json()).then((d) => d.value);
const shownNum = Number(online1.text.replace(/[^\d]/g, ''));
check('展示数值与远端计数器一致', shownNum === apiVal, `shown=${shownNum}, api=${apiVal}`);

await shot('nav-visit-online');

// 刷新后全局数字应 +1
await send('Page.reload');
await sleep(2500);
const online2 = await readCounter();
check('刷新页面后全局计数递增', online2.source === 'global' && Number(online2.text.replace(/[^\d]/g, '')) === apiVal + 1, JSON.stringify(online2));

/* 2. 断网降级：本机本地计数 */
await send('Network.setBlockedURLs', { urls: ['*abacus.jasoncameron.dev*'] });
await send('Page.reload');
await sleep(1200);
const local1 = await readCounter();
check('远端不可用时降级为本机访问计数', local1.source === 'local' && /^本机访问 [\d,]+ 次$/.test(local1.text), JSON.stringify(local1));

await send('Page.reload');
await sleep(1200);
const local2 = await readCounter();
check('本机计数随刷新累加', local2.source === 'local' && Number(local2.text.replace(/[^\d]/g, '')) === Number(local1.text.replace(/[^\d]/g, '')) + 1, JSON.stringify({ first: local1.text, second: local2.text }));

await shot('nav-visit-fallback');

ws.close();
chrome.kill();

const failed = results.filter((r) => !r.pass);
console.log('\n===== 访问计数器验证 =====');
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'} | ${r.name}${r.pass ? '' : '\n     -> ' + r.detail}`);
console.log(`\n共 ${results.length} 项，通过 ${results.length - failed.length} 项，失败 ${failed.length} 项`);
process.exit(failed.length ? 1 : 0);
