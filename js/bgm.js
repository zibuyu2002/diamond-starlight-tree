// 背景配乐：打开即播 + 单曲循环 + 被自动播放策略拦截时首触补播
// 曲目：蓝心羽《寂寞烟火》—— 音频文件放在 assets/music/bgm.mp3

const audio = document.getElementById('bgm');
const btn = document.getElementById('bgmBtn');

const VOLUME = 0.5;
let mutedByUser = false;
let unlocked = false;
let attempting = null;

// 被浏览器拦截时，在按钮上方冒一句轻提示，避免访客以为没声音
const hint = document.createElement('div');
hint.className = 'bgm-hint';
hint.textContent = '点一下屏幕，配乐响起 ♪';
document.body.appendChild(hint);

function setUI(state) {
  if (!btn) return;
  btn.classList.toggle('playing', state === 'playing');
  btn.classList.toggle('muted', state === 'muted');
  btn.classList.toggle('missing', state === 'missing');
  hint.classList.toggle('show', state === 'blocked');
  btn.title =
    state === 'playing' ? '正在播放：蓝心羽《寂寞烟火》（点击静音）'
      : state === 'muted' ? '已静音（点击恢复播放）'
        : state === 'missing' ? '配乐文件未就绪：请放入 assets/music/bgm.mp3'
          : '点击播放：蓝心羽《寂寞烟火》';
}

// 单一入口：同一时刻只允许一次 play() 尝试，避免重复调用互相打断
function attemptPlay() {
  if (!audio || mutedByUser) return Promise.resolve(false);
  if (attempting) return attempting;
  audio.volume = VOLUME;
  attempting = audio.play()
    .then(() => {
      setUI('playing');
      removeUnlockers();
      attempting = null;
      return true;
    })
    .catch(() => {
      setUI('blocked');
      attempting = null;
      return false;
    });
  return attempting;
}

// —— 解锁：任一用户手势 / 微信 JSBridge 就绪 / 页面重新可见时补播 ——
const GESTURES = ['pointerdown', 'touchstart', 'click', 'keydown'];

function onGesture(e) {
  // 点击配乐按钮时交给按钮自己的切换逻辑，避免双重触发
  if (e && btn && e.target instanceof Node && btn.contains(e.target)) return;
  if (!mutedByUser) attemptPlay();
}

function addUnlockers() {
  if (unlocked) return;
  unlocked = true;
  GESTURES.forEach((ev) => window.addEventListener(ev, onGesture, { passive: true, capture: true }));
  document.addEventListener('WeixinJSBridgeReady', () => onGesture(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) onGesture(); });
  window.addEventListener('pageshow', () => onGesture(), { passive: true });
}

function removeUnlockers() {
  if (!unlocked) return;
  unlocked = false;
  GESTURES.forEach((ev) => window.removeEventListener(ev, onGesture, { capture: true }));
}

if (audio) {
  audio.loop = true;
  audio.volume = VOLUME;

  // 双保险：某些浏览器忽略 loop 属性时，结束后手动回到开头
  audio.addEventListener('ended', () => {
    audio.currentTime = 0;
    if (!mutedByUser) attemptPlay();
  });

  audio.addEventListener('error', () => setUI('missing'));
  audio.addEventListener('playing', () => setUI('playing'));

  // 首屏立即尝试；失败则挂上「首次触摸补播」
  attemptPlay().then((ok) => { if (!ok) addUnlockers(); });
  audio.addEventListener('loadeddata', () => { if (audio.paused && !mutedByUser) addUnlockers(); });
}

if (btn) {
  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!audio) return;
    if (mutedByUser) {
      mutedByUser = false;
      const ok = await attemptPlay();
      if (!ok) addUnlockers();
    } else if (!audio.paused) {
      mutedByUser = true;
      audio.pause();
      setUI('muted');
    } else {
      const ok = await attemptPlay();
      if (!ok) addUnlockers();
    }
  });
}

// 与内置「八音盒 / 本地音乐 / 外放收音」互斥，避免两路声音打架
['musicBtn', 'liveListenBtn', 'tabAudioBtn'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', () => {
    if (audio && !audio.paused) {
      audio.pause();
      setUI('muted');
    }
  });
});