// 星钻圣诞树 · 慢节奏星海绽开 + 外圈薄纱 + 碎钻北极星 + 360° 照片定位主引擎
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  THEMES, TREE_BASE_Y, TREE_HEIGHT, TREE_BASE_R,
  buildTreeSandPositions, buildGalaxySea,
} from './config.js';
import {
  TREE_SAND_VERT, TREE_SAND_FRAG as BASE_TREE_FRAG, SEA_VERT, SEA_FRAG,
  createNeedleStarTexture, buildSpiralRibbonGeometry,
} from './shaders.js';
import {
  createGossamerVeil, createDiamondPolaris, createFallingDiamonds,
} from './veil.js';
import { createStarEffects } from './effects.js';
import { createSantaSystem } from './santa.js';
import { FLOW_PALETTES } from './palettes.js';
import { createWinterEnv } from './winter-env.js';

const TREE_COUNT = 54000;
const SEA_COUNT = 38000;
const PHOTO_SIZES = [0.64, 0.38, 0.54, 0.42, 0.60, 0.36, 0.48, 0.58, 0.40, 0.46];

// 彩色流转版专用片元着色器：把「粒子核心混向白光」的比例压低，
// 原版混白最高到 0.58，会把彩色树身冲成灰白；这里降到 0.26，颜色才立得住，
// 十字星芒与闪烁仍由 vFlash 单独驱动，碎钻感不丢。
const TREE_SAND_FRAG = BASE_TREE_FRAG
  .replace('clamp(core * 0.24 + vFlash * 0.28, 0.0, 0.58)', 'clamp(core * 0.09 + vFlash * 0.13, 0.0, 0.26)')
  .replace('col *= (1.04 + 0.38 * vFlash);', 'col *= (0.98 + 0.62 * vFlash);');

// 开场三幕舒缓节奏参数（总计约 11 秒）
const SEA_DUR = 3.8;      // 银河从漩涡中心慢慢绽开耗时
const LEAD_START = 1.6;   // 银河绽开近半时，领航星从容起飞
const LEAD_DUR = 7.8;     // 领航星优雅缓慢盘旋上升耗时（比之前慢一倍）
const LEAD_END = LEAD_START + LEAD_DUR; // 9.4s 落定树顶

export function createStarlightScene(container, onPhotoClick) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05131e');
  scene.fog = new THREE.FogExp2('#081b26', 0.0032);
  const aspect0 = window.innerWidth / window.innerHeight;
  const BASE_DIST = aspect0 < 0.72 ? 57 : (aspect0 < 1.05 ? 44 : 36);
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 260);
  camera.position.set(0, 6.4 * (BASE_DIST / 34), BASE_DIST);
  camera.lookAt(0, 2.9, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.34, 0.34, 0.80);
  composer.addPass(bloomPass);

  const root = new THREE.Group();
  scene.add(root);

  const starTex = createNeedleStarTexture();
  const effects = createStarEffects(root, scene, starTex);
  const veil = createGossamerVeil(root);
  const polaris = createDiamondPolaris(root, starTex);
  const diamondSnow = createFallingDiamonds(scene);
  const santa = createSantaSystem(scene, null);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  // 雪夜星河环境：天穹极光/银河 + 雪地暖光 + 远山松林 + 小鹿 + 顶星 + 雪地倒影
  const winter = createWinterEnv(scene, { groundY: TREE_BASE_Y, treeH: TREE_HEIGHT });

  // 1. 脚下浩瀚螺旋银河涟漪星海（38000 颗细沙，慢慢旋转绽开）
  const seaData = buildGalaxySea(SEA_COUNT);
  const seaGeo = new THREE.BufferGeometry();
  seaGeo.setAttribute('position', new THREE.BufferAttribute(seaData.positions, 3));
  seaGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SEA_COUNT * 3), 3));
  seaGeo.setAttribute('aRadius', new THREE.BufferAttribute(seaData.radii, 1));
  seaGeo.setAttribute('aCrest', new THREE.BufferAttribute(seaData.crestWeights, 1));
  seaGeo.setAttribute('aPhase', new THREE.BufferAttribute(seaData.phases, 1));
  const seaMat = new THREE.ShaderMaterial({
    vertexShader: SEA_VERT, fragmentShader: SEA_FRAG,
    uniforms: {
      uTime: { value: 0 }, uPixelRatio: { value: dpr },
      uSeaReveal: { value: 0 }, uPulseR: { value: 0 },
      uBass: { value: 0 }, uMid: { value: 0 }, uTreble: { value: 0 },
    },
    transparent: true, depthWrite: false, blending: THREE.NormalBlending, vertexColors: true,
  });
  const seaPoints = new THREE.Points(seaGeo, seaMat);
  root.add(seaPoints);
  // 雪夜版：脚下不再铺螺旋银河，改为真实雪地（保留对象以便形态切换逻辑不报错）
  seaPoints.visible = false;

  // 2. 36000 颗极细碎钻树身
  const shapes = buildTreeSandPositions(TREE_COUNT);
  const curPos = new Float32Array(shapes.tree);
  let targetPos = shapes.tree;
  const treeGeo = new THREE.BufferGeometry();
  treeGeo.setAttribute('position', new THREE.BufferAttribute(curPos, 3));
  treeGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TREE_COUNT * 3), 3));
  const treeSizes = Float32Array.from({ length: TREE_COUNT }, (_, i) =>
    shapes.isAccent[i] > 0.7 ? (4.6 + Math.random() * 4.2) : (1.55 + Math.random() * 1.95)
  );
  const treePhases = Float32Array.from({ length: TREE_COUNT }, () => Math.random() * Math.PI * 2);
  treeGeo.setAttribute('aSize', new THREE.BufferAttribute(treeSizes, 1));
  treeGeo.setAttribute('aPhase', new THREE.BufferAttribute(treePhases, 1));
  treeGeo.setAttribute('aBirth', new THREE.BufferAttribute(shapes.births, 1));
  treeGeo.setAttribute('aHeight', new THREE.BufferAttribute(shapes.heights, 1));
  treeGeo.setAttribute('aAccent', new THREE.BufferAttribute(shapes.isAccent, 1));

  const treeMat = new THREE.ShaderMaterial({
    vertexShader: TREE_SAND_VERT, fragmentShader: TREE_SAND_FRAG,
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: dpr }, uGrow: { value: 0 }, uSweep: { value: 0 }, uBeat: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.NormalBlending, vertexColors: true,
  });
  const treePoints = new THREE.Points(treeGeo, treeMat);
  root.add(treePoints);
  winter.setTreeSource(treeGeo);

  // ---------- 配色流转引擎 ----------
  // 树身慢旋时，颜色自下而上缓缓漫过：每组色停留一段时间，再用较长时间交叉过渡
  const FLOW = {
    hold: 12.0,    // 单组色停留（秒）
    cross: 10.0,   // 两组色交叉过渡（秒）
    wave: 0.62,    // 过渡在树身上铺开的空间跨度（0=整体同变，1=最慢的一道浪）
    buckets: 48,   // 颜色渐变查找表精度
    lift: 0.05,   // 整体提亮：向白光靠一点，保住碎钻的清透感
  };
  const SLOT = 7;
  // 着色器会把粒子中心混向白光、再叠一层泛光，实测会把饱和度冲淡到 1/4 左右，
  // 所以这里先把色盘推进色彩空间（提高饱和度），落到画面上才是想要的珠宝色
  const hsl = { h: 0, s: 0, l: 0 };
  const flowPal = FLOW_PALETTES.map((p) => {
    const list = [];
    for (let s = 0; s < SLOT; s++) {
      const c = new THREE.Color(p.treeColors[s % p.treeColors.length]);
      c.getHSL(hsl);
      c.setHSL(hsl.h, Math.min(1, hsl.s * 2.35), Math.min(0.86, hsl.l * 0.98));
      list.push(c);
    }
    return list;
  });
  const flow = { on: false, time: 0, lastKey: -1, pauseUntil: 0, manual: 1 };

  // 每颗粒子的换色延迟：主要由高度决定（底部先变、顶部后变），叠一点点闪烁抖动打散
  const flowDelay = new Float32Array(TREE_COUNT);
  for (let i = 0; i < TREE_COUNT; i++) {
    const h = shapes.heights[i];
    const jitter = 0.5 + 0.5 * Math.sin(treePhases[i] * 3.1);
    flowDelay[i] = Math.min(1, Math.max(0, 0.66 * h + 0.10 * jitter));
  }
  // 查找表：[局部进度桶][色槽] → 颜色
  const flowWhite = new THREE.Color(1, 1, 1);
  const flowTable = [];
  for (let b = 0; b < FLOW.buckets; b++) {
    const row = [];
    for (let s = 0; s < SLOT; s++) row.push(new THREE.Color());
    flowTable.push(row);
  }

  function paintFlow(ai, bi, p) {
    const A = flowPal[ai], B = flowPal[bi], N = FLOW.buckets;
    const span = 1 - FLOW.wave;
    const WHITE = flowWhite;
    for (let b = 0; b < N; b++) {
      const lv = b / (N - 1);
      const ease = lv * lv * (3 - 2 * lv);
      const row = flowTable[b];
      for (let s = 0; s < SLOT; s++) row[s].copy(A[s]).lerp(B[s], ease).lerp(WHITE, FLOW.lift);
    }
    const col = treeGeo.attributes.color;
    const arr = col.array;
    for (let i = 0; i < TREE_COUNT; i++) {
      let lv = (p - flowDelay[i] * FLOW.wave) / span;
      if (lv <= 0) lv = 0; else if (lv >= 1) lv = 1;
      const c = flowTable[(lv * (N - 1) + 0.5) | 0][i % SLOT];
      const i3 = i * 3;
      arr[i3] = c.r; arr[i3 + 1] = c.g; arr[i3 + 2] = c.b;
    }
    col.needsUpdate = true;
  }

  function updateFlow(dt) {
    if (!flow.on) return;
    if (performance.now() / 1000 < flow.pauseUntil) return;
    flow.time += dt;
    const cycle = FLOW.hold + FLOW.cross;
    const total = cycle * FLOW_PALETTES.length;
    const tt = flow.time % total;
    const ai = Math.floor(tt / cycle);
    const bi = (ai + 1) % FLOW_PALETTES.length;
    const local = tt - ai * cycle;
    const p = local > FLOW.hold ? (local - FLOW.hold) / FLOW.cross : 0;
    const key = ai * 1000 + Math.round(p * (FLOW.buckets - 1));
    if (key === flow.lastKey) return;
    flow.lastKey = key;
    paintFlow(ai, bi, p);
  }

  // 3. 两条极纤细流光银丝
  const ribbonMat1 = new THREE.LineBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.12 });
  const ribbonMat2 = new THREE.LineBasicMaterial({ color: 0xffd37a, transparent: true, opacity: 0.07 });
  const ribbonGeo1 = buildSpiralRibbonGeometry(5.5, 0, 1.035, 420);
  const ribbonGeo2 = buildSpiralRibbonGeometry(3.8, Math.PI, 1.07, 420);
  const ribbon1 = new THREE.Line(ribbonGeo1, ribbonMat1);
  const ribbon2 = new THREE.Line(ribbonGeo2, ribbonMat2);
  root.add(ribbon1, ribbon2);

  // 4. 动态满钻雪花相框小吊坠（支持 0 张空相册、文件夹自动扫图、网页随时多选追加）
  const photoGroup = new THREE.Group();
  root.add(photoGroup);
  let photoMeshes = [];
  let photos = [];
  const loader = new THREE.TextureLoader();
  const realFrameTex = loader.load('./assets/diamond-frame.png', (t) => { t.colorSpace = THREE.SRGBColorSpace; });
  let photosVisible = true;
  let hiddenPhotoIdx = -1;

  const FRAME_ASPECT = 622 / 878;
  function rebuildPhotos(newList) {
    // 清理旧挂件释放显存
    while (photoGroup.children.length) {
      const cg = photoGroup.children[0];
      cg.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (obj.material.map && obj.material.map !== realFrameTex) obj.material.map.dispose();
          obj.material.dispose();
        }
      });
      photoGroup.remove(cg);
    }
    photoMeshes = [];
    photos = Array.isArray(newList) ? newList : [];
    const total = photos.length;
    if (!total) return;

    photos.forEach((item, idx) => {
      const t = total === 1 ? 0.45 : (0.08 + (idx / (total - 1)) * 0.78);
      const y = TREE_BASE_Y + t * TREE_HEIGHT;
      const r = (1 - t) * TREE_BASE_R + 0.44;
      const angle = idx * 2.39996 + 0.5;
      const baseSize = PHOTO_SIZES[idx % PHOTO_SIZES.length] * (1.12 - t * 0.28);

      const fh = baseSize * 1.38;
      const fw = fh * FRAME_ASPECT;
      const pw = fw * 0.765;
      const ph = fh * 0.745;
      const boxAsp = pw / ph;

      const cardGroup = new THREE.Group();
      cardGroup.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      cardGroup.scale.setScalar(introTime >= LEAD_END ? 1.0 : 0.001);

      const rimMat = new THREE.MeshBasicMaterial({ map: realFrameTex, transparent: true, alphaTest: 0.03, depthWrite: false });
      const rimMesh = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), rimMat);
      rimMesh.position.z = 0.014;

      const picMat = new THREE.MeshBasicMaterial({ color: 0xdddddd });
      const picMesh = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), picMat);
      picMesh.position.set(0, -fh * 0.058, 0.004);
      picMesh.userData = { photoIndex: idx, item };
      rimMesh.userData = { photoIndex: idx, item };
      cardGroup.add(picMesh, rimMesh);

      const applyTex = (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        const img = tex.image;
        if (img?.width && img?.height) {
          const imgAsp = img.width / img.height;
          if (imgAsp > boxAsp) {
            tex.repeat.set(boxAsp / imgAsp, 1);
            tex.offset.set((1 - boxAsp / imgAsp) / 2, 0);
          } else {
            tex.repeat.set(1, imgAsp / boxAsp);
            tex.offset.set(0, (1 - imgAsp / boxAsp) / 2);
          }
        }
        picMat.color.setRGB(0.92, 0.92, 0.92);
        picMat.map = tex;
        picMat.needsUpdate = true;
      };
      loader.load(item.url, applyTex, undefined, () => {
        if (item.fallbackUrl) loader.load(item.fallbackUrl, applyTex);
      });

      const nebAng = idx * 2.39996, nebR = 6.8 + (idx % 3) * 2.0;
      cardGroup.userData = {
        heightNorm: t,
        tilt: ((idx % 5) - 2) * 0.045,
        treePos: cardGroup.position.clone(),
        nebulaPos: new THREE.Vector3(Math.cos(nebAng) * nebR, -1.5 + t * 9.5, Math.sin(nebAng) * nebR),
      };
      photoGroup.add(cardGroup);
      photoMeshes.push(picMesh, rimMesh);
    });
  }

  // 主题、形态与开场导演状态机
  let activeTheme = 'silver', activeShape = 'tree', introTime = 0, introLandedBurst = false;

  function replayIntro() {
    introTime = 0;
    introLandedBurst = false;
    treeMat.uniforms.uGrow.value = 0;
    treeMat.uniforms.uSweep.value = 0;
    seaMat.uniforms.uSeaReveal.value = 0;
    seaMat.uniforms.uPulseR.value = 0;
    ribbonGeo1.setDrawRange(0, 0);
    ribbonGeo2.setDrawRange(0, 0);
    veil.update(0, 0);
    effects.resetTrail();
    photoGroup.children.forEach((cg) => cg.scale.setScalar(0.001));
    if (activeShape !== 'tree') setShape('tree');
  }

  function setTheme(key, manual = true) {
    if (!THEMES[key]) return;
    activeTheme = key;
    const th = THEMES[key];
    document.documentElement.style.setProperty('--bg-top', th.bgTop);
    document.documentElement.style.setProperty('--bg-mid', th.bgMid);
    document.documentElement.style.setProperty('--bg-bot', th.bgBot);
    document.documentElement.style.setProperty('--accent', th.accent);
    document.documentElement.style.setProperty('--title-glow', th.titleGlow);
    const arcStop = document.getElementById('arcStopMid');
    if (arcStop) arcStop.setAttribute('stop-color', th.accent);
    scene.background.set(th.sceneBg);
    scene.fog.color.set(th.sceneBg);

    ribbonMat1.color.set(th.ribbonColor);
    ribbonMat2.color.set(th.accent);
    veil.setTheme(th);
    polaris.setTheme(th);
    diamondSnow.setTheme(th);
    santa.setTheme(th);
    effects.setEffectTheme(key, th);

    const tc = new THREE.Color();
    const colAttr = treeGeo.attributes.color;
    for (let i = 0; i < TREE_COUNT; i++) {
      tc.set(th.treeColors[i % th.treeColors.length]);
      colAttr.setXYZ(i, tc.r, tc.g, tc.b);
    }
    colAttr.needsUpdate = true;

    const cDeep = new THREE.Color(th.seaDeep), cMid = new THREE.Color(th.seaMid), cCrest = new THREE.Color(th.seaCrest);
    const seaCol = seaGeo.attributes.color;
    for (let i = 0; i < SEA_COUNT; i++) {
      const w = seaData.crestWeights[i];
      if (w < 0.55) tc.copy(cDeep).lerp(cMid, w / 0.55);
      else tc.copy(cMid).lerp(cCrest, (w - 0.55) / 0.45);
      seaCol.setXYZ(i, tc.r, tc.g, tc.b);
    }
    seaCol.needsUpdate = true;

    // 手动选色：把流转对齐到这组色，并暂停一会儿让用户看清，再自动续上
    const fi = FLOW_PALETTES.findIndex((p) => p.key === key);
    if (fi >= 0 && flow) {
      flow.time = fi * (FLOW.hold + FLOW.cross);
      flow.lastKey = -1;
      if (manual) flow.pauseUntil = performance.now() / 1000 + 14;
    }
  }

  function setShape(key) {
    if (!shapes[key]) return;
    activeShape = key;
    targetPos = shapes[key];
    const isTree = key === 'tree';
    ribbon1.visible = isTree;
    ribbon2.visible = isTree;
    veil.group.visible = isTree;
    polaris.group.visible = isTree;
    if (!isTree && introTime < LEAD_END) {
      introTime = LEAD_END + 1.5;
      treeMat.uniforms.uGrow.value = 1;
      seaMat.uniforms.uSeaReveal.value = 1;
      effects.updateLeadStar(1, false, 0, false);
    }
  }

  function setPhotosVisible(v) { photosVisible = v; photoGroup.visible = v; }
  function setPhotoHiddenIndex(idx) { hiddenPhotoIdx = idx; }

  // 算出树上第 idx 张照片在屏幕中心坐标系下的实时偏移像素（供 360° 旋飞出入使用）
  const projVec = new THREE.Vector3();
  function getPhotoScreenOffset(idx) {
    const cg = photoGroup.children[idx];
    if (!cg) return { dx: 0, dy: 80 };
    root.updateMatrixWorld();
    cg.getWorldPosition(projVec);
    projVec.project(camera);
    return {
      dx: projVec.x * (window.innerWidth * 0.5),
      dy: -projVec.y * (window.innerHeight * 0.5),
    };
  }

  setTheme('champagne', false);
  // 雪夜版默认锁定香槟金（与视频同款），配色流转默认关闭，点色卡可手动换
  paintFlow(1, 1, 0);
  replayIntro();

  const ctrl = {
    rotY: 0, rotX: 0.02, targetRotY: 0, targetRotX: 0.02,
    zoom: BASE_DIST, targetZoom: BASE_DIST, autoSpin: true,
    beat: 0, bass: 0, mid: 0, treble: 0,
  };
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  function hitTestPhoto(clientX, clientY) {
    if (!photosVisible) return false;
    pointer.x = (clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(photoMeshes, false);
    if (hits.length && hits[0].object.userData.photoIndex !== undefined) {
      onPhotoClick(hits[0].object.userData.photoIndex);
      return true;
    }
    return false;
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
  });

  const invRootQuat = new THREE.Quaternion();
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;
    introTime += dt;

    treeMat.uniforms.uTime.value = elapsed;
    treeMat.uniforms.uBeat.value = ctrl.beat;
    // 配色随慢旋缓缓流转（树落定后才开始，避免开场还在长树时抢戏）
    if (introTime > LEAD_END - 0.2) updateFlow(dt);
    seaMat.uniforms.uTime.value = elapsed;
    seaMat.uniforms.uBass.value = ctrl.bass;
    seaMat.uniforms.uMid.value = ctrl.mid;
    seaMat.uniforms.uTreble.value = ctrl.treble;

    // 1. 银河星海从容旋转绽开（0 ~ 3.8s）
    const seaRaw = Math.min(1, introTime / SEA_DUR);
    seaMat.uniforms.uSeaReveal.value = seaRaw * seaRaw * (3 - 2 * seaRaw);

    // 2. 领航星优雅缓慢螺旋上升（1.6s ~ 9.4s）→ 落定树顶碎钻北极星绽放
    let grow = 0, starOpacity = 0, starScale = 0.001;
    if (introTime < LEAD_START) {
      const pre = Math.max(0, (introTime - 0.8) / (LEAD_START - 0.8));
      effects.updateLeadStar(0, pre > 0.01, pre, pre > 0.5 && Math.random() < 0.35);
    } else if (introTime < LEAD_END) {
      const p = (introTime - LEAD_START) / LEAD_DUR;
      grow = 0.25 * p + 0.75 * (0.5 - 0.5 * Math.cos(p * Math.PI));
      treeMat.uniforms.uGrow.value = grow;
      ribbonGeo1.setDrawRange(0, Math.floor(grow * 421));
      ribbonGeo2.setDrawRange(0, Math.floor(Math.max(0, grow - 0.06) / 0.94 * 421));
      effects.updateLeadStar(grow, true, 1.0, true);
    } else {
      grow = 1.0;
      treeMat.uniforms.uGrow.value = 1.0;
      ribbonGeo1.setDrawRange(0, 421);
      ribbonGeo2.setDrawRange(0, 421);
      const after = introTime - LEAD_END;
      if (!introLandedBurst && activeShape === 'tree') {
        introLandedBurst = true;
        effects.emitSparkBurst(0, TREE_BASE_Y + TREE_HEIGHT + 0.52, 0, 95, 1.65, 0.3);
      }
      const leadFade = Math.max(0, 1 - after / 0.65);
      effects.updateLeadStar(1.0, leadFade > 0.01, leadFade, false);
      const pop = Math.min(1, after / 0.85);
      const easeOut = 1 - Math.pow(1 - pop, 3);
      starOpacity = easeOut;
      starScale = easeOut * (1.0 + 0.06 * Math.sin(elapsed * 2.5) + ctrl.beat * 0.18);
      treeMat.uniforms.uSweep.value = Math.min(1.2, after * 0.75);
      seaMat.uniforms.uPulseR.value = Math.min(28, after * 14.0);
    }

    veil.update(elapsed, grow);
    winter.update(dt, elapsed, grow);
    winter.setReflectionOpacity(activeShape === 'tree' ? 1 : 0);

    // 缓缓优雅自转
    if (ctrl.autoSpin) ctrl.targetRotY += dt * (introTime < LEAD_END ? 0.12 : 0.16);
    ctrl.rotY += (ctrl.targetRotY - ctrl.rotY) * 0.08;
    ctrl.rotX += (ctrl.targetRotX - ctrl.rotX) * 0.08;
    ctrl.zoom += (ctrl.targetZoom - ctrl.zoom) * 0.08;
    root.rotation.set(ctrl.rotX, ctrl.rotY, 0);
    seaPoints.rotation.y = elapsed * 0.045;
    camera.position.z = ctrl.zoom;
    camera.position.y = 6.4 * (ctrl.zoom / 36.0);
    camera.lookAt(0, 2.9, 0);

    invRootQuat.copy(root.quaternion).invert();
    polaris.update(elapsed, starOpacity, starScale, invRootQuat, camera.quaternion);

    const posArr = treeGeo.attributes.position.array;
    const speed = Math.min(1, dt * 3.6);
    for (let i = 0; i < posArr.length; i++) posArr[i] += (targetPos[i] - posArr[i]) * speed;
    treeGeo.attributes.position.needsUpdate = true;

    const targetPhotoScale = activeShape === 'tree' ? 1.0 : 2.15;
    photoGroup.children.forEach((cg, idx) => {
      const dst = activeShape === 'tree' ? cg.userData.treePos : cg.userData.nebulaPos;
      cg.position.lerp(dst, speed * 0.9);
      cg.position.y += Math.sin(elapsed * 1.3 + idx) * 0.0016;
      const shouldShow = grow >= cg.userData.heightNorm && idx !== hiddenPhotoIdx;
      const goal = shouldShow ? targetPhotoScale : 0.001;
      cg.scale.setScalar(THREE.MathUtils.lerp(cg.scale.x, goal, Math.min(1, dt * 6.0)));
      cg.quaternion.copy(invRootQuat).multiply(camera.quaternion);
      cg.rotateZ(cg.userData.tilt + Math.sin(elapsed * 1.1 + idx) * 0.03);
    });

    diamondSnow.update(dt, elapsed);
    santa.update(dt, elapsed);
    effects.updateTransients(dt, elapsed);
    composer.render();
  }
  animate();

  return {
    setTheme, setShape, setPhotosVisible, setPhotoHiddenIndex, getPhotoScreenOffset, replayIntro, rebuildPhotos,
    // 配色流转 API
    setPalette: (idx) => {
      const i = ((idx % FLOW_PALETTES.length) + FLOW_PALETTES.length) % FLOW_PALETTES.length;
      flow.on = false;
      flow.manual = i;
      flow.time = i * (FLOW.hold + FLOW.cross);
      flow.lastKey = -1;
      flow.pauseUntil = 0;
      paintFlow(i, i, 0);
      const p = FLOW_PALETTES[i];
      ribbonMat1.color.set(p.treeColors[4]);
      ribbonMat2.color.set(p.treeColors[1]);
      return p;
    },
    setColorFlow: (v) => {
      flow.on = !!v;
      flow.lastKey = -1;
      if (flow.on) flow.time = flow.manual * (FLOW.hold + FLOW.cross);
      return flow.on;
    },
    getColorFlow: () => flow.on,
    currentPalette: () => {
      if (!flow.on) return FLOW_PALETTES[flow.manual];
      const cycle = FLOW.hold + FLOW.cross;
      const total = cycle * FLOW_PALETTES.length;
      const tt = flow.time % total;
      const ai = Math.floor(tt / cycle);
      const local = tt - ai * cycle;
      // 过渡过半后，画面上已经是下一组更占主导，高亮也跟着走
      const idx = local > FLOW.hold + FLOW.cross * 0.5 ? (ai + 1) % FLOW_PALETTES.length : ai;
      return FLOW_PALETTES[idx];
    },
    paletteList: () => FLOW_PALETTES.map((p) => ({ key: p.key, name: p.name, note: p.note })),
    triggerDiamondRain: () => effects.triggerDiamondRain(8.0),
    triggerSanta: () => santa.launchSanta(),
    spawnFirework: () => effects.spawnFirework(),
    launchWishStar: () => effects.launchWishStar(activeTheme),
    hitTestPhoto, ctrl,
    get photos() { return photos; },
  };
}
