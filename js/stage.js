// 舞台层：标题在星树落定后浮现 + 底部中英歌词随音乐换行
import { LYRICS } from './lyrics.js';

const header = document.getElementById('topHeader');
const stage = document.getElementById('lyricStage');
const enEl = document.getElementById('lyricEn');
const zhEl = document.getElementById('lyricZh');
const audio = document.getElementById('bgm');

/* ---------- 1. 标题：等树长完再出现 ---------- */
// scene.js 里 LEAD_START 1.6s + LEAD_DUR 7.8s = 9.4s 落定，这里留 0.4s 余韵
const TITLE_DELAY = 9800;
let titleTimer = null;

function scheduleTitle() {
  if (!header) return;
  header.classList.add('is-hidden');
  clearTimeout(titleTimer);
  titleTimer = setTimeout(() => header.classList.remove('is-hidden'), TITLE_DELAY);
}

scheduleTitle();

['replayBtn', 'replayDockBtn'].forEach((id) => {
  const btn = document.getElementById(id);
  if (btn) btn.addEventListener('click', scheduleTitle);
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') scheduleTitle();
});

/* ---------- 2. 歌词同步 ---------- */
const LINES = LYRICS.filter((row) => row[0] >= 5); // 去掉开头的作词/作曲署名
let current = -1;
let fadeTimer = null;

function indexAt(t) {
  let lo = 0;
  let hi = LINES.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (LINES[mid][0] <= t) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

function paint(i) {
  const row = LINES[i];
  const en = row ? row[1] : '';
  const zh = row ? row[2] || '' : '';
  enEl.textContent = en;
  zhEl.textContent = zh;
  zhEl.style.display = zh ? '' : 'none';
}

function switchTo(i) {
  current = i;
  if (i < 0) {
    stage.classList.remove('show');
    return;
  }
  stage.classList.add('show');
  enEl.classList.add('swap');
  zhEl.classList.add('swap');
  clearTimeout(fadeTimer);
  fadeTimer = setTimeout(() => {
    paint(i);
    enEl.classList.remove('swap');
    zhEl.classList.remove('swap');
  }, 330);
}

function update() {
  const t = audio ? audio.currentTime : 0;
  const i = indexAt(t);
  if (i !== current) switchTo(i);
}

function tick() {
  update();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// 后台标签页 / 微信内置浏览器里 rAF 会被节流，用 timeupdate 兜底
if (audio) {
  audio.addEventListener('timeupdate', update);
  audio.addEventListener('seeked', update);
  audio.addEventListener('play', update);
  audio.addEventListener('loadedmetadata', update);
}

// 音频被静音/暂停时不打断，只是把歌词层压暗一点点
if (audio) {
  audio.addEventListener('pause', () => stage.classList.add('dim'));
  audio.addEventListener('play', () => stage.classList.remove('dim'));
}