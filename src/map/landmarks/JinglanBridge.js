import * as THREE from 'three';

/**
 * 静兰大桥精雕增强层：参考柳州静兰大桥（1992 年上承式钢筋混凝土双肋拱桥，2007 年改建保留桥墩、
 * 拓宽为双向 6 车道）重建五跨双肋拱、桥墩、拱上立柱、白色石栏杆、桥灯、桥名牌与桥头花坛。
 * 原有桥面/引道由路网层生成，本层只叠加结构细节，不重复铺设车行道。
 */

const PATH_A = [[5228, 464], [5848, 859]];
const PATH_B = [[5234, 451], [5857, 847]];
const S0 = [(PATH_A[0][0] + PATH_B[0][0]) / 2, (PATH_A[0][1] + PATH_B[0][1]) / 2];
const S1 = [(PATH_A[1][0] + PATH_B[1][0]) / 2, (PATH_A[1][1] + PATH_B[1][1]) / 2];
const DX = S1[0] - S0[0], DZ = S1[1] - S0[1];
const LEN = Math.hypot(DX, DZ);
const UX = DX / LEN, UZ = DZ / LEN;
const NX = -UZ, NZ = UX;
const HALF_DECK = 7.1; // 两幅车行道中心距中线偏移
// 车行道 5.3m + 路缘 0.22m + 人行道 1.8m，栏杆/灯杆必须落在人行道外缘之外，避免压进车道
const OUTER_EDGE = 14.6;
const SPAN_T = [0.055, 0.232, 0.409, 0.586, 0.763, 0.945];

function makeSignMat(text, sub, { w = 1024, h = 280, bg = '#1f4f7a', fg = '#ffffff', accent = '#f2d58a', border = 10 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accent; ctx.lineWidth = border;
  ctx.strokeRect(border / 2 + 4, border / 2 + 4, w - border - 8, h - border - 8);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  ctx.font = `900 ${Math.round(h * 0.46)}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.fillText(text, w / 2, h * 0.42);
  ctx.font = `700 ${Math.round(h * 0.2)}px "Microsoft YaHei", "PingFang SC", sans-serif`;
  ctx.fillStyle = accent;
  ctx.fillText(sub, w / 2, h * 0.79);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex });
}

export function createJinglanBridge({ mapCtx, collision, roadShared } = {}) {
  const group = new THREE.Group();
  group.name = 'JinglanBridge';
  const waterY = Number.isFinite(mapCtx?.waterY) ? mapCtx.waterY : -5.0;
  const extraObstacleMeshes = [];

  const at = (s, lateral = 0) => [S0[0] + UX * s + NX * lateral, S0[1] + UZ * s + NZ * lateral];

  // ---------- 桥面高程采样（优先读取实际可行走桥面，失败时用拱形纵坡兜底） ----------
  const N_ST = 41;
  const deckY = new Array(N_ST).fill(NaN);
  for (let i = 0; i < N_ST; i++) {
    const t = i / (N_ST - 1);
    const s = LEN * t;
    let best = NaN;
    for (const lat of [-HALF_DECK, HALF_DECK]) {
      const [x, z] = at(s, lat);
      const r = collision?.sampleWalkableY?.(x, z, null);
      if (r && Number.isFinite(r.y) && r.y > waterY + 4.2) best = Number.isFinite(best) ? Math.max(best, r.y) : r.y;
    }
    if (Number.isFinite(best)) deckY[i] = best;
  }
  const valid = deckY.filter((v) => Number.isFinite(v));
  if (valid.length < 8) {
    for (let i = 0; i < N_ST; i++) {
      const t = i / (N_ST - 1);
      deckY[i] = waterY + 2.2 + 10.6 * Math.pow(Math.sin(Math.PI * t), 0.62);
    }
  } else {
    // 用有效采样填补端部缺失
    for (let i = 0; i < N_ST; i++) {
      if (Number.isFinite(deckY[i])) continue;
      let a = i - 1, b = i + 1;
      while (a >= 0 && !Number.isFinite(deckY[a])) a--;
      while (b < N_ST && !Number.isFinite(deckY[b])) b++;
      if (a >= 0 && b < N_ST) deckY[i] = deckY[a] + (deckY[b] - deckY[a]) * ((i - a) / (b - a));
      else deckY[i] = Number.isFinite(deckY[a]) ? deckY[a] : Number.isFinite(deckY[b]) ? deckY[b] : waterY + 9;
    }
  }
  const yAtT = (t) => {
    const f = Math.max(0, Math.min(1, t)) * (N_ST - 1);
    const i = Math.floor(f), k = f - i;
    return i >= N_ST - 1 ? deckY[N_ST - 1] : deckY[i] * (1 - k) + deckY[i + 1] * k;
  };
  const yAtS = (s) => yAtT(s / LEN);

  // ---------- 材质 ----------
  const mats = {
    concrete: new THREE.MeshStandardMaterial({ color: 0xdcd8cc, roughness: 0.92 }),
    concreteDark: new THREE.MeshStandardMaterial({ color: 0xb9b4a6, roughness: 0.94 }),
    marble: new THREE.MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.82 }),
    pierStain: new THREE.MeshStandardMaterial({ color: 0x7d8b84, roughness: 0.95 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.6, metalness: 0.35 }),
    red: new THREE.MeshStandardMaterial({ color: 0xb52a2a, roughness: 0.75 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd9a93a, roughness: 0.45, metalness: 0.35 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x6b543c, roughness: 0.98 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.95 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.92 }),
    bauhinia: new THREE.MeshStandardMaterial({ color: 0xf29ac0, roughness: 0.85 }),
    bauhiniaLight: new THREE.MeshStandardMaterial({ color: 0xf7bdd4, roughness: 0.85 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4f8a4b, roughness: 0.92 }),
  };
  const glowLantern = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });

  const addMesh = (geo, mat, x, y, z, opts = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (opts.rotY) m.rotation.y = opts.rotY;
    if (opts.name) m.name = opts.name;
    if (opts.obstacle) { m.userData.obstacle = true; extraObstacleMeshes.push(m); }
    group.add(m);
    return m;
  };

  // 用于实例化的临时对象
  const dummy = new THREE.Object3D();
  const alignBox = (ax, ay, az, bx, by, bz, sx, sy, sz, out) => {
    // 以 a->b 为局部 X 轴，生成盒体矩阵
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const len = Math.hypot(dx, dy, dz) || 0.001;
    const dir = new THREE.Vector3(dx / len, dy / len, dz / len);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    dummy.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    dummy.quaternion.copy(q);
    dummy.scale.set(len * sx, sy, sz);
    dummy.updateMatrix();
    out.push(dummy.matrix.clone());
  };

  // ---------- 五跨双肋拱 + 拱上立柱 + 横撑 ----------
  const ribMatrices = [];
  const colMatrices = [];
  const strutMatrices = [];
  for (let sp = 0; sp < SPAN_T.length - 1; sp++) {
    const tA = SPAN_T[sp], tB = SPAN_T[sp + 1];
    const sA = tA * LEN, sB = tB * LEN;
    const midT = (tA + tB) * 0.5;
    const deckBottomMid = yAtT(midT) - 1.15;
    const springY = waterY + 0.9;
    const rise = deckBottomMid - springY;
    if (rise < 3.5) continue;
    const archY = (u) => springY + rise * Math.pow(Math.max(0, 4 * u * (1 - u)), 0.88);
    for (const lat of [-HALF_DECK, HALF_DECK]) {
      const SEG = 18;
      for (let k = 0; k < SEG; k++) {
        const u0 = k / SEG, u1 = (k + 1) / SEG;
        const s0 = sA + (sB - sA) * u0, s1 = sA + (sB - sA) * u1;
        const [x0, z0] = at(s0, lat), [x1, z1] = at(s1, lat);
        const y0 = archY(u0) - 0.85, y1 = archY(u1) - 0.85;
        alignBox(x0, y0, z0, x1, y1, z1, 1.04, 1.7, 1.55, ribMatrices);
      }
      // 拱上立柱
      for (let u = 0.1; u <= 0.901; u += 0.1) {
        const s = sA + (sB - sA) * u;
        const [x, z] = at(s, lat);
        const top = yAtS(s) - 1.15;
        const bottom = archY(u);
        const h = top - bottom;
        if (h < 0.7) continue;
        dummy.position.set(x, (top + bottom) / 2, z);
        dummy.quaternion.identity();
        dummy.scale.set(0.85, h, 0.85);
        dummy.updateMatrix();
        colMatrices.push(dummy.matrix.clone());
      }
    }
    // 两肋间横撑
    for (const u of [0.2, 0.4, 0.6, 0.8]) {
      const s = sA + (sB - sA) * u;
      const [x, z] = at(s, 0);
      const y = archY(u) - 0.9;
      dummy.position.set(x, y, z);
      dummy.quaternion.identity();
      dummy.scale.set(0.7, 0.75, HALF_DECK * 2 - 1.2);
      dummy.updateMatrix();
      strutMatrices.push(dummy.matrix.clone());
    }
  }
  const addInstanced = (geo, mat, matrices, name) => {
    if (!matrices.length) return null;
    const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
    for (let i = 0; i < matrices.length; i++) inst.setMatrixAt(i, matrices[i]);
    inst.name = name;
    inst.frustumCulled = false;
    group.add(inst);
    return inst;
  };
  addInstanced(new THREE.BoxGeometry(1, 1, 1), mats.concrete, ribMatrices, 'JinglanArchRibs');
  addInstanced(new THREE.BoxGeometry(1, 1, 1), mats.concrete, colMatrices, 'JinglanSpandrelColumns');
  addInstanced(new THREE.BoxGeometry(1, 1, 1), mats.concreteDark, strutMatrices, 'JinglanArchStruts');

  // ---------- 桥墩与承台 ----------
  const pierHeights = [];
  for (let i = 0; i < SPAN_T.length; i++) {
    const s = SPAN_T[i] * LEN;
    const [x, z] = at(s, 0);
    const topY = waterY + 1.5;
    const bottomY = waterY - 7.5;
    const h = topY - bottomY;
    const pier = addMesh(new THREE.BoxGeometry(4.2, h, 5.0), mats.concreteDark, x, (topY + bottomY) / 2, z, { rotY: Math.atan2(UX, UZ), obstacle: true, name: 'JinglanBridgePier_' + i });
    pier.userData.obstacle = true; extraObstacleMeshes.push(pier);
    // 墩身水线色带
    addMesh(new THREE.BoxGeometry(4.26, 1.5, 5.06), mats.pierStain, x, waterY + 0.75, z, { rotY: Math.atan2(UX, UZ), name: 'JinglanPierWaterline_' + i });
    // 墩帽横梁（承托两肋）
    const capY = topY - 0.6;
    addMesh(new THREE.BoxGeometry(HALF_DECK * 2 + 3.6, 1.5, 3.6), mats.concrete, x, capY, z, { rotY: Math.atan2(UX, UZ), name: 'JinglanPierCap_' + i });
    pierHeights.push(h);
  }

  // ---------- 白色石栏杆（外侧）+ 栏杆灯 ----------
  const postMatrices = [], railTopMatrices = [], railMidMatrices = [];
  for (const side of [-1, 1]) {
    const lat = side * OUTER_EDGE;
    const step = 3.4;
    const n = Math.floor(LEN / step);
    for (let i = 0; i <= n; i++) {
      const s = i * step;
      const t = s / LEN;
      if (t < 0.015 || t > 0.985) continue;
      const [x, z] = at(s, lat);
      const y = yAtS(s);
      dummy.position.set(x, y + 0.62, z);
      dummy.quaternion.identity();
      dummy.scale.set(0.26, 1.24, 0.26);
      dummy.updateMatrix();
      postMatrices.push(dummy.matrix.clone());
      // 柱头
      if (i < n) {
        const s2 = (i + 1) * step;
        const [x2, z2] = at(s2, lat);
        const y2 = yAtS(s2);
        alignBox(x, y + 1.14, z, x2, y2 + 1.14, z2, 1.02, 0.18, 0.3, railTopMatrices);
        alignBox(x, y + 0.58, z, x2, y2 + 0.58, z2, 1.0, 0.13, 0.18, railMidMatrices);
      }
    }
  }
  addInstanced(new THREE.BoxGeometry(1, 1, 1), mats.marble, postMatrices, 'JinglanBalustradePosts');
  addInstanced(new THREE.BoxGeometry(1, 1, 1), mats.marble, railTopMatrices, 'JinglanBalustradeRails');
  addInstanced(new THREE.BoxGeometry(1, 1, 1), mats.marble, railMidMatrices, 'JinglanBalustradeMidRails');

  // ---------- 桥灯（双侧对称双臂宫灯） ----------
  const poleMatrices = [], armMatrices = [], lanternMatrices = [];
  const lampStep = 34;
  for (const side of [-1, 1]) {
    const lat = side * (OUTER_EDGE - 0.35);
    for (let s = lampStep * 0.5; s < LEN; s += lampStep) {
      const t = s / LEN;
      if (t < 0.03 || t > 0.97) continue;
      const [x, z] = at(s, lat);
      const y = yAtS(s);
      // 灯杆
      dummy.position.set(x, y + 4.1, z);
      dummy.quaternion.identity();
      dummy.scale.set(0.18, 8.2, 0.18);
      dummy.updateMatrix();
      poleMatrices.push(dummy.matrix.clone());
      // 灯臂（沿横向伸向车道内侧）
      const ax = x - NX * side * 0.9, az = z - NZ * side * 0.9;
      alignBox(x, y + 8.15, z, ax, y + 8.15, az, 1.0, 0.16, 0.16, armMatrices);
      // 双灯笼
      for (const off of [-0.9, 0.9]) {
        const lx = x - NX * side * 0.9 + UX * off, lz = z - NZ * side * 0.9 + UZ * off;
        dummy.position.set(lx, y + 7.7, lz);
        dummy.quaternion.identity();
        dummy.scale.set(0.34, 0.52, 0.34);
        dummy.updateMatrix();
        lanternMatrices.push(dummy.matrix.clone());
      }
    }
  }
  addInstanced(new THREE.CylinderGeometry(0.5, 0.62, 1, 8), mats.steel, poleMatrices, 'JinglanBridgeLampPoles');
  addInstanced(new THREE.BoxGeometry(1, 1, 1), mats.steel, armMatrices, 'JinglanBridgeLampArms');
  addInstanced(new THREE.CylinderGeometry(0.5, 0.62, 1, 6), glowLantern, lanternMatrices, 'JinglanBridgeLanterns');

  // ---------- 桥名牌（桥头双面牌 + 跨中石匾） ----------
  const endSignMat = makeSignMat('静兰大桥', 'JINGLAN BRIDGE · 1992', { w: 1024, h: 300, bg: '#1f4f7a', fg: '#ffffff', accent: '#f2d58a', border: 10 });
  for (const t of [0.025, 0.975]) {
    for (const side of [-1, 1]) {
      const s = t * LEN;
      const [x, z] = at(s, side * (OUTER_EDGE + 1.6));
      const y = yAtS(s);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.58), endSignMat);
      board.position.set(x, y + 3.4, z);
      board.rotation.y = Math.atan2(UX, UZ) + (t < 0.5 ? Math.PI : 0);
      group.add(board);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.58), endSignMat);
      back.position.set(x - (t < 0.5 ? -UX : UX) * 0.06, y + 3.4, z - (t < 0.5 ? -UZ : UZ) * 0.06);
      back.rotation.y = Math.atan2(UX, UZ) + (t < 0.5 ? 0 : Math.PI);
      group.add(back);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(5.7, 1.85, 0.16), mats.steel);
      frame.position.set(x, y + 3.4, z);
      frame.rotation.y = Math.atan2(UX, UZ) + (t < 0.5 ? Math.PI : 0);
      group.add(frame);
      for (const off of [-2.2, 2.2]) {
        const px = x + UX * off, pz = z + UZ * off;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.3, 8), mats.steel);
        post.position.set(px, y + 2.15, pz);
        post.userData.obstacle = true; extraObstacleMeshes.push(post);
        group.add(post);
      }
    }
  }
  const plaqueMat = makeSignMat('静兰大桥', 'JINGLAN BRIDGE', { w: 900, h: 260, bg: '#efe9da', fg: '#3a2a1a', accent: '#a83226', border: 10 });
  for (const side of [-1, 1]) {
    const s = LEN * 0.5;
    const [x, z] = at(s, side * (OUTER_EDGE + 0.55));
    const y = yAtS(s);
    const plq = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.26), plaqueMat);
    plq.position.set(x, y + 2.2, z);
    plq.rotation.y = Math.atan2(UX, UZ) + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    group.add(plq);
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.42, 0.18), mats.marble);
    back.position.set(x - NX * side * 0.08, y + 2.2, z - NZ * side * 0.08);
    back.rotation.y = Math.atan2(UX, UZ) + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    group.add(back);
    for (const off of [-1.8, 1.8]) {
      const px = x + UX * off, pz = z + UZ * off;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.4, 8), mats.marble);
      post.position.set(px, y + 1.2, pz);
      group.add(post);
    }
  }

  // ---------- 桥头花坛与紫荆树（仅落在陆地桥头） ----------
  const addTree = (x, y, z, scale = 1, pink = true) => {
    const tree = new THREE.Group();
    tree.position.set(x, y, z);
    tree.scale.setScalar(scale);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 3.4, 8), mats.trunk);
    trunk.position.y = 1.7; trunk.userData.obstacle = true; extraObstacleMeshes.push(trunk); tree.add(trunk);
    const m1 = pink ? mats.bauhinia : mats.leaf;
    const m2 = pink ? mats.bauhiniaLight : mats.leaf;
    const blobs = [[0, 4.3, 0, 2.3], [-1.4, 3.9, 0.5, 1.8], [1.4, 4.0, -0.5, 1.7], [0.2, 5.2, 0.3, 1.6]];
    blobs.forEach(([bx, by, bz, br], i) => {
      const blob = new THREE.Mesh(new THREE.SphereGeometry(br, 9, 8), i % 2 ? m2 : m1);
      blob.position.set(bx, by, bz); blob.scale.y = 0.82; tree.add(blob);
    });
    group.add(tree);
  };
  const groundFootprint = roadShared?.groundFootprint;
  for (const t of [0.012, 0.988]) {
    for (const side of [-1, 1]) {
      const s = t * LEN;
      const [x, z] = at(s, side * (OUTER_EDGE + 5.0));
      const groundH = mapCtx?.sampleHeight ? mapCtx.sampleHeight(x, z) : waterY + 3;
      if (groundH < waterY + 2.0) continue;
      // 桥头花坛若压到道路/引道或桥面，直接跳过，避免长在车道中间
      if (groundFootprint && typeof groundFootprint.clearanceToOther === 'function') {
        if (groundFootprint.clearanceToOther(x, z, -1, -999, 1, 12) < 3.2) continue;
      }
      const walkY = collision?.sampleWalkableY?.(x, z, null)?.y;
      if (Number.isFinite(walkY) && walkY > groundH + 1.2) continue;
      // 花坛
      const planter = addMesh(new THREE.BoxGeometry(5.0, 0.75, 5.0), mats.stone, x, groundH + 0.375, z, { obstacle: true, name: 'JinglanBridgePlanter' });
      planter.userData.obstacle = true; extraObstacleMeshes.push(planter);
      addMesh(new THREE.BoxGeometry(4.4, 0.18, 4.4), mats.soil, x, groundH + 0.78, z);
      addTree(x, groundH + 0.85, z, 1.15, true);
      // 花丛
      const cols = [0xe85d75, 0xf2c14e, 0xf7f1e3, 0xb47ad9];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const fm = new THREE.MeshStandardMaterial({ color: cols[i % 4], roughness: 0.8 });
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.26, 6, 6), fm);
        fl.position.set(x + Math.cos(a) * 1.8, groundH + 0.98, z + Math.sin(a) * 1.8);
        group.add(fl);
      }
    }
  }

  group.userData.extraObstacleMeshes = extraObstacleMeshes;
  group.userData.deckYRange = [Math.min(...deckY), Math.max(...deckY)];
  return group;
}
