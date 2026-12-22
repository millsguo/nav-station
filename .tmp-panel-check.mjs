import { spawn } from 'node:child_process';
import fs from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9334;
const URL = 'file:///Users/millsguo/WebstormProjects/nav-station/index.html';
const PROFILE = '/tmp/nav-verify-profile2';
fs.rmSync(PROFILE, { recursive: true, force: true });

const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--window-size=1280,700', URL], { stdio: 'ignore' });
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

await send('Page.enable');
await send('Runtime.enable');
await sleep(900);

// 打开面板并等待动画结束（窗口故意缩小到 700 高，让面板与站点卡片重叠）
await evalJS(`document.getElementById('engineButton').click(); true;`, false);
await sleep(500);

const overlap = await evalJS(`(() => {
  const panel = document.getElementById('enginePanel');
  const card = document.querySelector('.site-card');
  const pr = panel.getBoundingClientRect();
  const cr = card.getBoundingClientRect();
  const overlapY = Math.min(pr.bottom, cr.bottom) - Math.max(pr.top, cr.top);
  const overlapX = Math.min(pr.right, cr.right) - Math.max(pr.left, cr.left);
  const x = (Math.max(pr.left, cr.left) + Math.min(pr.right, cr.right)) / 2;
  const y = (Math.max(pr.top, cr.top) + Math.min(pr.bottom, cr.bottom)) / 2;
  const topEl = document.elementFromPoint(x, y);
  return {
    overlap: overlapX > 0 && overlapY > 0,
    overlapX: Math.round(overlapX),
    overlapY: Math.round(overlapY),
    topElementIsPanelItem: !!(topEl && topEl.closest && topEl.closest('#enginePanel')),
    topElementDesc: topEl ? (topEl.closest('#enginePanel') ? 'panel' : topEl.className) : null,
    panelBg: getComputedStyle(panel).backgroundColor,
    panelOpacity: getComputedStyle(panel).opacity,
  };
})()`, false);
console.log('OVERLAP_CHECK=' + JSON.stringify(overlap));
console.log(overlap.overlap && overlap.topElementIsPanelItem && overlap.panelOpacity === '1' ? 'PASS 面板层级与不透明度正确' : 'FAIL 面板被遮挡或仍透明');

await shot('nav-verify-panel-fixed');
ws.close();
chrome.kill();
