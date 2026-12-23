// 星钻圣诞树 · 雪夜星河环境层（视频同款：深蓝雪夜 / 绿极光 / 银河 / 远山松林 / 小鹿 / 雪地倒影 / 顶星）
// 只做「环境」，不改动任何既有页面；由 scene-winter.js 调用。
import * as THREE from 'three';

/* ---------------- 画布纹理工具 ---------------- */
function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

// 五角星顶星：暖金核心 + 十字辉光 + 星芒
function createTopStarTexture() {
  const S = 512;
  const c = makeCanvas(S);
  const ctx = c.getContext('2d');
  const cx = S / 2, cy = S / 2;
  // 外圈柔光
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 0.5);
  glow.addColorStop(0, 'rgba(255,246,214,0.95)');
  glow.addColorStop(0.12, 'rgba(255,226,150,0.55)');
  glow.addColorStop(0.34, 'rgba(255,203,110,0.18)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, S, S);

  // 十字星芒
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((Math.PI / 2) * i);
    const lg = ctx.createLinearGradient(0, 0, S * 0.5, 0);
    lg.addColorStop(0, 'rgba(255,240,200,0.55)');
    lg.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, -S * 0.006);
    ctx.lineTo(S * 0.5, 0);
    ctx.lineTo(0, S * 0.006);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';

  // 五角星本体（描边 + 淡填充）
  const star = (R, r) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? R : r;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.shadowColor = 'rgba(255,228,160,0.95)';
  ctx.shadowBlur = S * 0.055;
  ctx.lineJoin = 'round';
  star(S * 0.30, S * 0.126);
  const fill = ctx.createRadialGradient(cx, cy, 0, cx, cy, S * 0.30);
  fill.addColorStop(0, 'rgba(255,252,236,0.98)');
  fill.addColorStop(0.45, 'rgba(255,232,168,0.55)');
  fill.addColorStop(1, 'rgba(255,214,130,0.14)');
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = S * 0.016;
  ctx.strokeStyle = 'rgba(255,248,222,0.95)';
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 小鹿剪影（站立、侧身朝左）
function createDeerTexture(facing = 1) {
  const S = 512;
  const c = makeCanvas(S);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  ctx.save();
  ctx.translate(S / 2, S / 2);
  ctx.scale(facing * (S / 340), S / 340);
  ctx.translate(-170, -170);
  ctx.fillStyle = 'rgba(9, 22, 32, 0.96)';
  ctx.strokeStyle = 'rgba(9, 22, 32, 0.96)';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const P = new Path2D();
  // 躯干
  P.moveTo(70, 168);
  P.bezierCurveTo(58, 148, 62, 128, 84, 120);
  P.bezierCurveTo(112, 110, 152, 108, 186, 112);
  P.bezierCurveTo(214, 115, 236, 124, 246, 140);
  P.bezierCurveTo(252, 152, 246, 166, 232, 172);
  P.bezierCurveTo(206, 182, 160, 184, 124, 180);
  P.bezierCurveTo(98, 177, 78, 176, 70, 168);
  // 颈部
  P.moveTo(196, 116);
  P.bezierCurveTo(206, 92, 214, 70, 224, 56);
  P.bezierCurveTo(232, 46, 246, 44, 252, 52);
  P.bezierCurveTo(256, 60, 250, 66, 242, 68);
  P.bezierCurveTo(238, 84, 234, 104, 230, 122);
  P.bezierCurveTo(220, 128, 206, 128, 196, 116);
  // 头
  P.moveTo(234, 52);
  P.bezierCurveTo(250, 40, 268, 38, 276, 46);
  P.bezierCurveTo(282, 52, 278, 60, 268, 62);
  P.bezierCurveTo(258, 66, 244, 64, 236, 60);
  P.closePath();
  ctx.fill(P);

  // 腿
  const leg = (x1, x2, y1, y2, w) => {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(x1 - 3, (y1 + y2) / 2, x2, y2);
    ctx.stroke();
  };
  leg(112, 108, 176, 262, 7);
  leg(132, 128, 178, 264, 7);
  leg(196, 200, 178, 260, 7);
  leg(214, 218, 176, 262, 7);

  // 尾巴
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(246, 142);
  ctx.quadraticCurveTo(258, 138, 262, 146);
  ctx.stroke();

  // 鹿角
  ctx.lineWidth = 5;
  const antler = (bx, by, dir) => {
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(bx + 6 * dir, by - 26, bx + 14 * dir, by - 44);
    ctx.moveTo(bx + 8 * dir, by - 22);
    ctx.quadraticCurveTo(bx + 22 * dir, by - 30, bx + 26 * dir, by - 42);
    ctx.moveTo(bx + 11 * dir, by - 34);
    ctx.quadraticCurveTo(bx + 24 * dir, by - 44, bx + 22 * dir, by - 56);
    ctx.stroke();
  };
  antler(250, 52, 1);
  antler(240, 50, -1);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------------- 主环境 ---------------- */
export function createWinterEnv(scene, opts = {}) {
  const groundY = opts.groundY ?? -5.4;
  const treeH = opts.treeH ?? 16.0;

  const env = new THREE.Group();
  env.name = 'winter-env';
  scene.add(env);

  /* 1. 天穹：渐变夜空 + 极光帘幕 + 银河带 + 星点 + 远山剪影 */
  const skyUniforms = {
    uTime: { value: 0 },
    uTop: { value: new THREE.Color(0.006, 0.022, 0.055) },
    uMid: { value: new THREE.Color(0.016, 0.058, 0.090) },
    uHor: { value: new THREE.Color(0.031, 0.094, 0.122) },
    uAuroraA: { value: new THREE.Color(0.16, 0.86, 0.60) },
    uAuroraB: { value: new THREE.Color(0.46, 0.42, 0.95) },
    uAuroraMix: { value: 1.0 },
    uGalaxy: { value: 1.0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vDir;
      uniform float uTime, uAuroraMix, uGalaxy;
      uniform vec3 uTop, uMid, uHor, uAuroraA, uAuroraB;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i), b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 5; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; }
        return s;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        float az = atan(d.z, d.x);

        vec3 col = mix(uHor, uMid, smoothstep(-0.01, 0.30, h));
        col = mix(col, uTop, smoothstep(0.24, 0.95, h));

        // 极光帘幕（右上方为主，缓慢流动）
        float t = uTime * 0.03;
        float band = fbm(vec2(az * 1.8 + t * 0.55, h * 2.4 - t * 0.22));
        float curtain = smoothstep(0.50, 0.86, band);
        float vfade = smoothstep(0.04, 0.26, h) * (1.0 - smoothstep(0.52, 0.92, h));
        float fil = smoothstep(0.50, 0.95, fbm(vec2(az * 8.0 + t * 1.1, h * 0.9)));
        float aur = curtain * vfade * (0.50 + 0.80 * fil);
        float side = smoothstep(-0.6, 0.9, cos(az - 0.5));   // 偏右
        vec3 aurCol = mix(uAuroraA, uAuroraB, smoothstep(0.10, 0.72, h) * 0.85);
        col += aurCol * aur * (0.55 + 0.75 * side) * 1.55 * uAuroraMix;

        // 银河带（斜贯天空）
        vec3 mwN = normalize(vec3(0.36, 0.62, 0.70));
        float distB = dot(d, mwN);
        float mwBand = exp(-pow(distB / 0.26, 2.0));
        float dust = fbm(vec2(az * 3.0, h * 6.5) * 1.3 + 11.0);
        float dust2 = fbm(vec2(az * 7.0, h * 12.0) + 3.0);
        col += vec3(0.26, 0.24, 0.40) * mwBand * (0.45 + 0.85 * dust) * uGalaxy;
        col += vec3(0.52, 0.42, 0.60) * mwBand * pow(dust2, 2.4) * 0.70 * uGalaxy;

        // 星点
        vec2 g = vec2(az, asin(clamp(h, -1.0, 1.0))) * 300.0;
        vec2 gi = floor(g);
        float rnd = hash21(gi);
        float star = step(0.9955, rnd);
        float tw = 0.55 + 0.45 * sin(uTime * 1.6 + rnd * 61.0);
        vec2 f = fract(g) - 0.5;
        float dot_ = smoothstep(0.40, 0.0, length(f)) * star * tw;
        dot_ *= 0.6 + 0.8 * hash21(gi + 3.7);
        col += vec3(0.90, 0.95, 1.0) * dot_ * 1.5 * smoothstep(0.03, 0.16, h);

        // 远山剪影
        float ridge = 0.010 + 0.075 * fbm(vec2(az * 1.6 + 3.0, 0.5));
        float mtn = step(h, ridge) * smoothstep(-0.05, 0.005, h + 0.05);
        col = mix(col, vec3(0.020, 0.048, 0.068), clamp(mtn, 0.0, 1.0) * 0.92);

        // 地平线松林带：一株一株的针叶尖塔剪影
        float fc = az * 150.0;
        float fcell = floor(fc);
        float ffrac = fract(fc);
        float frnd = hash21(vec2(fcell, 7.3));
        float spikeShape = pow(1.0 - abs(ffrac - 0.5) * 2.0, 1.35);
        float fh = 0.0016 + 0.0150 * spikeShape * (0.45 + 0.85 * frnd);
        float forestMask = step(h, fh) * smoothstep(-0.035, 0.004, h + 0.035);
        col = mix(col, vec3(0.006, 0.014, 0.022), clamp(forestMask, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 32), skyMat);
  sky.renderOrder = -20;
  sky.frustumCulled = false;
  env.add(sky);

  /* 2. 雪地：冷蓝雪面 + 树下暖光池 + 雪晶闪烁 + 远处融入夜色 */
  const groundMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uLight: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */`
      varying vec2 vP;
      void main() {
        vP = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec2 vP;
      uniform float uTime, uLight;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i), b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0)), d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        float r = length(vP);
        vec3 farC = vec3(0.021, 0.050, 0.062);
        vec3 nearC = vec3(0.011, 0.028, 0.037);
        vec3 col = mix(farC, nearC, smoothstep(80.0, 2.0, r));

        // 树下暖金光池
        float pool = exp(-pow(r / 5.8, 2.0));
        col += vec3(0.60, 0.42, 0.16) * pool * 0.70 * uLight;

        // 雪面极轻微的起伏（只做明暗，不做颗粒）
        float n = vnoise(vP * 1.2) * 0.6 + vnoise(vP * 3.4) * 0.4;
        col += (n - 0.5) * 0.010;

        // 贴地平线的一层薄雪光
        col += vec3(0.010, 0.020, 0.024) * smoothstep(80.0, 122.0, r);

        float a = 1.0 - smoothstep(88.0, 128.0, r);
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(130, 96), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = groundY;
  ground.renderOrder = -5;
  env.add(ground);

  /* 2b. 雪地里的碎光点：圆润柔光、稀疏散落、各自呼吸闪烁 */
  const GLINT_N = 1700;
  const glintPos = new Float32Array(GLINT_N * 3);
  const glintCol = new Float32Array(GLINT_N * 3);
  const glintSize = new Float32Array(GLINT_N);
  const glintPhase = new Float32Array(GLINT_N);
  const cWarm = new THREE.Color('#ffcf80');
  const cCool = new THREE.Color('#cbe9ff');
  const cTmp = new THREE.Color();
  for (let i = 0; i < GLINT_N; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1.6 + Math.pow(Math.random(), 0.78) * 76;
    glintPos[i * 3] = Math.cos(a) * r;
    glintPos[i * 3 + 1] = groundY + 0.04 + Math.random() * 0.06;
    glintPos[i * 3 + 2] = Math.sin(a) * r;
    cTmp.copy(Math.random() < 0.40 ? cWarm : cCool).lerp(new THREE.Color('#ffffff'), Math.random() * 0.30);
    glintCol[i * 3] = cTmp.r; glintCol[i * 3 + 1] = cTmp.g; glintCol[i * 3 + 2] = cTmp.b;
    glintSize[i] = 0.55 + Math.random() * 1.9;
    glintPhase[i] = Math.random() * Math.PI * 2;
  }
  const glintGeo = new THREE.BufferGeometry();
  glintGeo.setAttribute('position', new THREE.BufferAttribute(glintPos, 3));
  glintGeo.setAttribute('color', new THREE.BufferAttribute(glintCol, 3));
  glintGeo.setAttribute('aSize', new THREE.BufferAttribute(glintSize, 1));
  glintGeo.setAttribute('aPhase', new THREE.BufferAttribute(glintPhase, 1));
  const glintMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uLight: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    vertexShader: /* glsl */`
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime, uPixelRatio, uLight;
      varying vec3 vC;
      varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.30 + 0.70 * pow(0.5 + 0.5 * sin(uTime * 1.5 + aPhase), 2.0);
        float d = length(mv.xyz);
        vA = tw * smoothstep(95.0, 14.0, d) * (0.35 + 0.65 * uLight);
        vC = color;
        gl_PointSize = aSize * uPixelRatio * (24.0 / max(0.001, -mv.z));
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vC;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5, 0.5));
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.02, d) * vA;
        if (a <= 0.002) discard;
        gl_FragColor = vec4(vC, a);
      }
    `,
  });
  const glints = new THREE.Points(glintGeo, glintMat);
  glints.frustumCulled = false;
  glints.renderOrder = -1;
  env.add(glints);

  /* 3. 远处松林剪影（实例化圆锥） */
  const TREE_N = 210;
  const coneGeo = new THREE.ConeGeometry(1, 1, 5, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({ color: 0x04101a, transparent: true, opacity: 0.88, side: THREE.DoubleSide });
  const forest = new THREE.InstancedMesh(coneGeo, coneMat, TREE_N);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v3 = new THREE.Vector3();
  const sc = new THREE.Vector3();
  for (let i = 0; i < TREE_N; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = 74 + Math.random() * 26;
    const h = 0.95 + Math.random() * 1.7;
    const w = h * (0.13 + Math.random() * 0.06);
    v3.set(Math.cos(a) * rad, groundY + h / 2, Math.sin(a) * rad);
    sc.set(w, h, w);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI);
    m4.compose(v3, q, sc);
    forest.setMatrixAt(i, m4);
  }
  forest.instanceMatrix.needsUpdate = true;
  forest.visible = false;
  env.add(forest);

  /* 4. 小鹿剪影 */
  const deerTexL = createDeerTexture(1);
  const deerTexR = createDeerTexture(-1);
  const deerGroup = new THREE.Group();
  const deerSpec = [
    { x: -10.5, z: 6.2, s: 1.45, tex: deerTexL },
    { x: 9.6, z: 4.4, s: 1.30, tex: deerTexR },
    { x: 12.6, z: -3.0, s: 1.05, tex: deerTexL },
  ];
  deerSpec.forEach((d) => {
    const mat = new THREE.SpriteMaterial({ map: d.tex, transparent: true, depthWrite: false, opacity: 0.92, fog: false });
    const sp = new THREE.Sprite(mat);
    sp.position.set(d.x, groundY + d.s * 0.33, d.z);
    sp.scale.set(d.s, d.s, 1);
    deerGroup.add(sp);
  });
  env.add(deerGroup);

  /* 5. 树顶五角星 */
  const starTex = createTopStarTexture();
  const topStar = new THREE.Sprite(new THREE.SpriteMaterial({
    map: starTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false,
  }));
  topStar.position.set(0, groundY + treeH + 0.95, 0);
  topStar.scale.setScalar(0.01);
  env.add(topStar);

  /* 6. 雪地里的树身倒影（复用树粒子几何，镜像 + 衰减） */
  let refPoints = null;
  let refGeo = null;
  let refMat = null;
  const refUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    uGrow: { value: 0 },
    uOpacity: { value: 1 },
    uGroundY: { value: groundY },
    uTreeH: { value: treeH },
  };
  function setTreeSource(geometry) {
    if (refPoints) { env.remove(refPoints); refPoints = null; }
    if (!geometry) return;
    refGeo = geometry;
    const mat = new THREE.ShaderMaterial({
      uniforms: refUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: /* glsl */`
        attribute float aSize;
        attribute float aHeight;
        attribute float aAccent;
        uniform float uTime, uPixelRatio, uGrow, uGroundY, uTreeH;
        varying vec3 vColor;
        varying float vFade;
        void main() {
          vec3 p = position;
          float above = p.y - uGroundY;
          p.y = uGroundY - above * 0.88;
          p.x *= 1.0 + 0.04 * (above / uTreeH);
          p.z *= 1.0 - 0.04 * (above / uTreeH);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float show = smoothstep(aHeight, aHeight + 0.015, uGrow);
          float hN = clamp(above / uTreeH, 0.0, 1.0);
          float near = smoothstep(0.0, 8.0, length(mv.xyz));
          vFade = show * near * (0.42 + 0.58 * aAccent) * (1.0 - 0.55 * hN);
          vColor = color;
          gl_PointSize = aSize * 0.92 * uPixelRatio * (16.0 / max(0.001, -mv.z));
        }
      `,
      fragmentShader: /* glsl */`
        varying vec3 vColor;
        varying float vFade;
        uniform float uOpacity;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5, 0.5));
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.06, d) * vFade * uOpacity * 0.95;
          if (a <= 0.001) discard;
          gl_FragColor = vec4(vColor * 1.05, a);
        }
      `,
    });
    refMat = mat;
    refPoints = new THREE.Points(geometry, mat);
    refPoints.frustumCulled = false;
    refPoints.renderOrder = -2;
    env.add(refPoints);
  }

  /* 7. 更新 */
  let starPop = 0;
  function update(dt, elapsed, grow = 0) {
    skyUniforms.uTime.value = elapsed;
    groundMat.uniforms.uTime.value = elapsed;
    groundMat.uniforms.uLight.value = Math.min(1, grow * 1.05);
    glintMat.uniforms.uTime.value = elapsed;
    glintMat.uniforms.uLight.value = Math.min(1, grow * 1.05);
    refUniforms.uTime.value = elapsed;
    refUniforms.uGrow.value = grow;

    // 顶星：树落定后弹现，缓慢呼吸
    if (grow > 0.995) {
      starPop = Math.min(1, starPop + dt * 1.5);
    }
    const ease = 1 - Math.pow(1 - starPop, 3);
    topStar.material.opacity = ease;
    const s = ease * (4.6 + 0.18 * Math.sin(elapsed * 2.2));
    topStar.scale.setScalar(Math.max(0.01, s));
    topStar.position.y = groundY + treeH + 0.75 + Math.sin(elapsed * 1.1) * 0.06;

    // 小鹿轻呼吸
    deerGroup.children.forEach((sp, i) => {
      sp.material.opacity = 0.88 + 0.06 * Math.sin(elapsed * 0.7 + i);
    });
  }

  return {
    group: env,
    setTreeSource,
    setReflectionOpacity: (v) => { refUniforms.uOpacity.value = v; },
    setAurora: (v) => { skyUniforms.uAuroraMix.value = v; },
    update,
    ground,
    sky,
  };
}
