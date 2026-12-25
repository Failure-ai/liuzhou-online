import * as THREE from 'three';

/**
 * 鼓山公园（古亭片区·阳和新区）：参考柳州鼓山公园实景（人工湖、鹅卵石、小桥、重檐亭、
 * 大鼓与鼓锤雕塑、康养设施、环湖步道、景观灯与密植绿化）进行精细化重建。
 * 位于 (7382, 613)，占地约 6.2 万㎡，静态低面模型，0 动态光源。
 */

const CX = 7382, CZ = 613;
const LOCAL_CENTER = { x: CX, z: CZ };

// 核心手工区数据（同时供 StreetChunkStreamer 公园撒树避让使用）
const LAKE = { x: -8, z: 25, rx: 66, rz: 82 };
const CIRCLES = [
  [70, -72, 15],      // 鼓山亭
  [-112, 58, 20],     // 大鼓雕塑广场
  [58, -155, 22],     // 康养设施区
  [-82, -118, 13],    // 公厕
  [96, 132, 22],      // 儿童游乐区
  [-28, 112, 17],     // 假山瀑布
  [-88, 88, 14],      // 观景平台
  [98, 4, 16],        // 廊架
];
const RECTS = [
  [-140, -84, 30, 86],    // 大鼓广场铺装
  [4 - 15, 4 + 15, -204, -184],   // 南入口广场
  [36 - 14, 36 + 14, 180, 198],   // 北入口广场
  [-134, -112, 0, 22],    // 西入口广场
];
// 环湖步道 + 各节点支路（局部坐标）
const PATHS = [
  ellipsePts(-8, 25, 82, 98, 44),
  [[-8, -73], [-6, -105], [0, -150], [4, -186]],
  [[-8, 123], [12, 148], [26, 168], [36, 186]],
  [[-90, 25], [-108, 18], [-118, 12]],
  [[74, 25], [88, -10], [92, -45], [82, -64], [70, -72]],
  [[-90, 25], [-102, 42], [-110, 56]],
  [[-72, -48], [-79, -84], [-82, -110]],
  [[0, -73], [28, -110], [52, -142]],
  [[60, 78], [84, 102], [95, 120]],
  [[-68, 96], [-48, 106], [-30, 112]],
  [[-90, 62], [-89, 80], [-88, 88]],
];

function ellipsePts(cx, cz, rx, rz, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]);
  }
  return out;
}
function distToSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az; const l2 = dx * dx + dz * dz;
  let t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
function inLakeLocal(lx, lz, scale = 1) {
  const dx = (lx - LAKE.x) / (LAKE.rx * scale), dz = (lz - LAKE.z) / (LAKE.rz * scale);
  return dx * dx + dz * dz < 1;
}
/** 供街区撒树避让：返回 true 表示该点位于鼓山公园手工景观核心区（湖面、建筑、铺装、步道） */
export function isGushanParkCrafted(x, z) {
  const lx = x - CX, lz = z - CZ;
  if (Math.abs(lx) > 190 || Math.abs(lz) > 250) return false;
  if (inLakeLocal(lx, lz, 1.16)) return true;
  for (const [cx, cz, r] of CIRCLES) if (Math.hypot(lx - cx, lz - cz) < r) return true;
  for (const [x0, x1, z0, z1] of RECTS) if (lx >= x0 && lx <= x1 && lz >= z0 && lz <= z1) return true;
  for (const path of PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      if (distToSeg(lx, lz, path[i][0], path[i][1], path[i + 1][0], path[i + 1][1]) < 3.6) return true;
    }
  }
  return false;
}

function makeSignMat(text, sub, { w = 1024, h = 256, bg = '#1e4a3a', fg = '#fff7e0', accent = '#e8c46a', border = 12, font = 900 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  if (border > 0) { ctx.strokeStyle = accent; ctx.lineWidth = border; ctx.strokeRect(border / 2 + 4, border / 2 + 4, w - border - 8, h - border - 8); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (sub) {
    ctx.fillStyle = fg;
    ctx.font = `${font} ${Math.round(h * 0.44)}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.fillText(text, w / 2, h * 0.42);
    ctx.font = `700 ${Math.round(h * 0.19)}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.fillStyle = accent;
    ctx.fillText(sub, w / 2, h * 0.78);
  } else {
    ctx.fillStyle = fg;
    ctx.font = `${font} ${Math.round(h * 0.55)}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.fillText(text, w / 2, h * 0.52);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex });
}
function makeDrumHeadMat() {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 256);
  g.addColorStop(0, '#f7e9c6'); g.addColorStop(0.72, '#efdcae'); g.addColorStop(1, '#c9a86a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#a83226'; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(256, 256, 232, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(256, 256, 196, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#a83226'; ctx.beginPath(); ctx.arc(256, 256, 46, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillStyle = i % 2 ? '#c9a23a' : '#a83226';
    ctx.beginPath(); ctx.arc(256 + Math.cos(a) * 130, 256 + Math.sin(a) * 130, 18, 0, Math.PI * 2); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
}

export function createGushanPark({ mapCtx } = {}) {
  const group = new THREE.Group();
  group.name = 'GushanPark';
  const groundY = mapCtx?.sampleHeight ? mapCtx.sampleHeight(CX, CZ) : -2.2;
  group.position.set(CX, groundY, CZ);

  const extraObstacleMeshes = [];
  const walkableMeshes = [];
  const mats = {
    stone: new THREE.MeshStandardMaterial({ color: 0xd8d0be, roughness: 0.95 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0xb9b1a0, roughness: 0.95, side: THREE.DoubleSide }),
    pebble: new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.98 }),
    water: new THREE.MeshStandardMaterial({ color: 0x3a8fb7, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.86, side: THREE.DoubleSide }),
    waterFall: new THREE.MeshStandardMaterial({ color: 0xcfe9f5, roughness: 0.15, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
    grass: new THREE.MeshStandardMaterial({ color: 0x5fa35a, roughness: 0.95 }),
    lawn: new THREE.MeshStandardMaterial({ color: 0x6cb364, roughness: 0.95 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.9 }),
    marble: new THREE.MeshStandardMaterial({ color: 0xf0ede4, roughness: 0.82 }),
    red: new THREE.MeshStandardMaterial({ color: 0xb52a2a, roughness: 0.72 }),
    redDark: new THREE.MeshStandardMaterial({ color: 0x8e1f1f, roughness: 0.8 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd9a93a, roughness: 0.45, metalness: 0.35 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x3b4754, roughness: 0.82 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.86 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x6f4a2a, roughness: 0.9 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.9 }),
    rock: new THREE.MeshStandardMaterial({ color: 0x8a8f92, roughness: 0.96 }),
    rockDark: new THREE.MeshStandardMaterial({ color: 0x6f7477, roughness: 0.96 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.92 }),
    bauhinia: new THREE.MeshStandardMaterial({ color: 0xf29ac0, roughness: 0.85 }),
    bauhiniaLight: new THREE.MeshStandardMaterial({ color: 0xf7bdd4, roughness: 0.85 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4f8a4b, roughness: 0.92 }),
    leafLight: new THREE.MeshStandardMaterial({ color: 0x6aa85e, roughness: 0.92 }),
    sand: new THREE.MeshStandardMaterial({ color: 0xe6d3a3, roughness: 0.98 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x3f6f52, roughness: 0.95 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x3f7fbf, roughness: 0.7 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.7 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xf08a3c, roughness: 0.75 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x6b543c, roughness: 0.98 }),
  };
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe0a0 });
  const glowWarm = new THREE.MeshBasicMaterial({ color: 0xffc36b });

  // ---------- 基础几何工具 ----------
  const addMesh = (geo, mat, x, y, z, { rotY = 0, name = '', obstacle = false, walkable = false, parent = group } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rotY) m.rotation.y = rotY;
    if (name) m.name = name;
    if (obstacle) { m.userData.obstacle = true; extraObstacleMeshes.push(m); }
    if (walkable) { m.userData.walkable = true; walkableMeshes.push(m); }
    parent.add(m);
    return m;
  };
  const addBox = (w, h, d, x, y, z, mat, opts = {}) => addMesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, opts);
  const addCyl = (rt, rb, h, x, y, z, mat, seg = 12, opts = {}) => addMesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z, opts);
  const addSphere = (r, x, y, z, mat, seg = 10, opts = {}) => addMesh(new THREE.SphereGeometry(r, seg, seg), mat, x, y, z, opts);
  const addCone = (r, h, x, y, z, mat, seg = 8, opts = {}) => addMesh(new THREE.ConeGeometry(r, h, seg), mat, x, y + h / 2, z, opts);

  // ---------- 地面铺装与草坪 ----------
  // 中央草坪微地形（略高于地面）
  addCyl(150, 150, 0.08, 0, 0.0, 0, mats.lawn, 40, { name: 'GushanParkLawn' });
  // 主环路铺装带（手工石纹色）
  const pathMat = mats.stone;
  const pathEdgeMat = mats.stoneDark;

  // 生成平滑带状步道网格（Catmull-Rom 采样）
  function buildPathRibbon(points, width, y, mat, name) {
    const curve = new THREE.CatmullRomCurve3(points.map(([px, pz]) => new THREE.Vector3(px, 0, pz)), false, 'catmullrom', 0.35);
    const len = curve.getLength();
    const n = Math.max(6, Math.ceil(len / 2.4));
    const pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const nx = -tan.z, nz = tan.x;
      const hw = width / 2;
      pos.push(p.x - nx * hw, y, p.z - nz * hw, p.x + nx * hw, y, p.z + nz * hw);
      if (i < n) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.name = name || '';
    m.userData.walkable = false;
    group.add(m);
    return curve;
  }
  PATHS.forEach((path, i) => {
    // 深色路缘底带 + 浅色路面
    buildPathRibbon(path, 3.7, 0.06, pathEdgeMat, `GushanPathEdge_${i}`);
    buildPathRibbon(path, 3.1, 0.09, pathMat, `GushanPath_${i}`);
  });

  // ---------- 人工湖 + 鹅卵石驳岸 ----------
  const LAKE_SEG = 48;
  const blobR = (a, k = 1) => 1 + 0.07 * Math.sin(3 * a + 0.6) * k + 0.045 * Math.cos(5 * a - 0.4) * k;
  function lakeRing(scale, k = 1) {
    const out = [];
    for (let i = 0; i < LAKE_SEG; i++) {
      const a = (i / LAKE_SEG) * Math.PI * 2;
      const r = blobR(a, k) * scale;
      out.push([LAKE.x + Math.cos(a) * LAKE.rx * r, LAKE.z + Math.sin(a) * LAKE.rz * r]);
    }
    return out;
  }
  function buildRingFan(ring, y, mat, name) {
    const pos = [LAKE.x, y, LAKE.z];
    for (const [px, pz] of ring) pos.push(px, y, pz);
    const idx = [];
    for (let i = 0; i < ring.length; i++) idx.push(0, 1 + ((i + 1) % ring.length), 1 + i);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    group.add(m);
    return m;
  }
  function buildRingStrip(inner, outer, y, mat, name) {
    const pos = [], idx = [];
    for (let i = 0; i < inner.length; i++) {
      pos.push(inner[i][0], y, inner[i][1], outer[i][0], y, outer[i][1]);
      const a = i * 2, b = a + 1, c = ((i + 1) % inner.length) * 2, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    group.add(m);
    return m;
  }
  const lakeInner = lakeRing(1.0);
  const lakeOuter = lakeRing(1.14, 0.8);
  buildRingStrip(lakeInner, lakeOuter, 0.07, mats.pebble, 'GushanLakeShore');
  // 湖底暗色
  const lakeBed = buildRingFan(lakeRing(1.0), 0.04, new THREE.MeshStandardMaterial({ color: 0x1f5a6e, roughness: 0.9 }), 'GushanLakeBed');
  // 水面
  const lakeWater = buildRingFan(lakeRing(1.0), 0.12, mats.water, 'GushanLakeWater');
  // 鹅卵石点缀（InstancedMesh）
  const pebbleGeo = new THREE.DodecahedronGeometry(0.32, 0);
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, mats.stoneDark, 110);
  {
    const dummy = new THREE.Object3D();
    let seed = 7;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 110; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 1.02 + rnd() * 0.11;
      const px = LAKE.x + Math.cos(a) * LAKE.rx * blobR(a, 0.8) * r;
      const pz = LAKE.z + Math.sin(a) * LAKE.rz * blobR(a, 0.8) * r;
      dummy.position.set(px, 0.16, pz);
      const s = 0.55 + rnd() * 0.9;
      dummy.scale.set(s, s * 0.55, s);
      dummy.rotation.set(rnd() * 0.4, rnd() * Math.PI, rnd() * 0.4);
      dummy.updateMatrix();
      pebbleInst.setMatrixAt(i, dummy.matrix);
    }
  }
  pebbleInst.name = 'GushanLakePebbles';
  group.add(pebbleInst);

  // ---------- 湖面石拱桥（小桥） ----------
  {
    const x0 = -82, x1 = 66, z = LAKE.z;
    const L = x1 - x0;
    const W = 4.8;
    const N = 40;
    const topPos = [], topIdx = [];
    const sidePos = [], sideIdx = [];
    const archY = (t) => 0.24 + 2.6 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const px = x0 + L * t;
      const py = archY(t);
      const th = 0.42;
      // 桥面（宽 W）
      topPos.push(px, py, z - W / 2, px, py, z + W / 2);
      if (i < N) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; topIdx.push(a, b, c, b, d, c); }
      // 桥侧立面
      sidePos.push(px, py, z - W / 2, px, py - th, z - W / 2);
      sidePos.push(px, py, z + W / 2, px, py - th, z + W / 2);
      if (i < N) {
        const a = i * 4, b = a + 1, c = a + 2, d = a + 3;
        const e = a + 4, f = a + 5, g = a + 6, h = a + 7;
        sideIdx.push(a, b, e, b, f, e);
        sideIdx.push(c, g, d, d, g, h);
      }
    }
    const topGeo = new THREE.BufferGeometry();
    topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
    topGeo.setIndex(topIdx); topGeo.computeVertexNormals();
    const topMesh = new THREE.Mesh(topGeo, mats.stone);
    topMesh.name = 'GushanLakeBridgeDeck';
    topMesh.userData.walkable = true;
    walkableMeshes.push(topMesh);
    group.add(topMesh);
    const sideGeo = new THREE.BufferGeometry();
    sideGeo.setAttribute('position', new THREE.Float32BufferAttribute(sidePos, 3));
    sideGeo.setIndex(sideIdx); sideGeo.computeVertexNormals();
    group.add(new THREE.Mesh(sideGeo, mats.stoneDark));

    // 白色石栏杆（两侧）
    for (const side of [-1, 1]) {
      const zz = z + side * (W / 2 - 0.18);
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const px = x0 + L * t;
        const py = archY(t);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.0, 0.24), mats.marble);
        post.position.set(px, py + 0.5, zz);
        group.add(post);
      }
      // 扶手分段
      for (let i = 0; i < 16; i++) {
        const t0 = i / 16, t1 = (i + 1) / 16;
        const ax = x0 + L * t0, ay = archY(t0) + 1.0, bx = x0 + L * t1, by = archY(t1) + 1.0;
        const len = Math.hypot(bx - ax, by - ay);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.05, 0.16, 0.22), mats.marble);
        rail.position.set((ax + bx) / 2, (ay + by) / 2, zz);
        rail.rotation.z = Math.atan2(by - ay, bx - ax);
        group.add(rail);
      }
    }
    // 桥头抱鼓石
    for (const ex of [x0, x1]) for (const side of [-1, 1]) {
      addSphere(0.48, ex, 0.62, z + side * (W / 2 + 0.12), mats.marble, 8);
    }
  }

  // ---------- 鼓山亭（重檐四角亭） ----------
  {
    const px = 70, pz = -72;
    const baseH = 0.8;
    const platform = addBox(12.5, baseH, 12.5, px, 0.02, pz, mats.marble, { walkable: true, name: 'GushanPavilionPlatform' });
    platform.userData.surfaceType = 'landmark';
    // 台阶（西侧）
    addBox(3.4, 0.4, 4.2, px - 7.9, 0.02, pz, mats.marble, { walkable: true });
    addBox(2.4, 0.8, 4.2, px - 7.0, 0.02, pz, mats.marble, { walkable: true });
    // 四根朱红柱
    for (const sx of [-4.4, 4.4]) for (const sz of [-4.4, 4.4]) {
      addCyl(0.34, 0.4, 4.4, px + sx, baseH, pz + sz, mats.red, 12, { obstacle: true });
      addCyl(0.55, 0.6, 0.28, px + sx, baseH, pz + sz, mats.marble, 10);
    }
    // 额枋与挂落
    for (const [w, d, x, z] of [[9.6, 0.42, 0, -4.4], [9.6, 0.42, 0, 4.4], [0.42, 9.6, -4.4, 0], [0.42, 9.6, 4.4, 0]]) {
      addBox(w, 0.5, d, px + x, baseH + 4.3, pz + z, mats.redDark);
    }
    // 斗拱层
    addBox(10.2, 0.42, 10.2, px, baseH + 4.78, pz, mats.woodDark);
    // 下层屋檐（四角攒尖）
    const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(9.4, 2.2, 4, 1), mats.roof);
    lowerRoof.rotation.y = Math.PI / 4;
    lowerRoof.position.set(px, baseH + 4.78 + 1.1, pz);
    group.add(lowerRoof);
    // 上层亭身与上层屋檐
    addBox(4.6, 1.15, 4.6, px, baseH + 6.1, pz, mats.redDark);
    const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(6.3, 2.0, 4, 1), mats.roof);
    upperRoof.rotation.y = Math.PI / 4;
    upperRoof.position.set(px, baseH + 7.25 + 1.0, pz);
    group.add(upperRoof);
    addCyl(0.28, 0.36, 0.9, px, baseH + 9.15, pz, mats.gold, 8);
    addSphere(0.36, px, baseH + 10.15, pz, mats.gold, 10);
    // 亭内石桌石凳
    addCyl(0.9, 1.0, 0.78, px, baseH, pz, mats.marble, 12);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      addCyl(0.34, 0.4, 0.46, px + Math.cos(a) * 2.1, baseH, pz + Math.sin(a) * 2.1, mats.stoneDark, 10);
    }
    // 亭匾
    const plaque = makeSignMat('鼓山亭', 'GUSHAN PAVILION', { w: 640, h: 220, bg: '#3a2418', fg: '#f7e2a8', accent: '#d9a93a', border: 8 });
    const plaqueMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.05), plaque);
    plaqueMesh.position.set(px - 4.85, baseH + 3.75, pz);
    plaqueMesh.rotation.y = -Math.PI / 2;
    group.add(plaqueMesh);
    // 亭外栏杆（柱间，留出入口）
    for (const [ax, az, bx, bz] of [[-4.4, -4.4, 4.4, -4.4], [4.4, -4.4, 4.4, 4.4], [4.4, 4.4, -4.4, 4.4]]) {
      const len = Math.hypot(bx - ax, bz - az);
      const rail = addBox(len - 0.8, 0.12, 0.12, px + (ax + bx) / 2, baseH + 0.78, pz + (az + bz) / 2, mats.redDark);
      rail.rotation.y = Math.atan2(-(bz - az), bx - ax);
      const mid = addBox(len - 0.8, 0.1, 0.1, px + (ax + bx) / 2, baseH + 0.42, pz + (az + bz) / 2, mats.redDark);
      mid.rotation.y = Math.atan2(-(bz - az), bx - ax);
    }
  }

  // ---------- 大鼓与鼓锤雕塑（鼓山公园标志） ----------
  {
    const px = -112, pz = 58;
    // 圆形铺装广场
    addCyl(17, 17, 0.1, px, 0.05, pz, mats.stone, 28, { name: 'GushanDrumPlaza' });
    // 两层石台基
    addBox(15, 0.5, 10.5, px, 0.12, pz, mats.stoneDark, { obstacle: true });
    addBox(12.4, 0.5, 8.2, px, 0.62, pz, mats.marble, { obstacle: true });
    // 朱红鼓架
    for (const sx of [-4.6, 4.6]) {
      addBox(0.5, 4.4, 0.5, px + sx, 1.1, pz - 2.1, mats.redDark, { obstacle: true });
      addBox(0.5, 4.4, 0.5, px + sx, 1.1, pz + 2.1, mats.redDark, { obstacle: true });
      addBox(0.55, 0.45, 5.2, px + sx, 5.2, pz, mats.redDark, { obstacle: true });
      addBox(0.36, 3.6, 0.36, px + sx, 1.1, pz, mats.red, { obstacle: true });
    }
    // 大鼓（轴向沿 X，鼓面朝东西）
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 4.0, 28, 1, false), mats.red);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(px, 6.1, pz);
    group.add(drum);
    // 鼓面
    const headMat = makeDrumHeadMat();
    for (const sx of [-2.02, 2.02]) {
      const head = new THREE.Mesh(new THREE.CircleGeometry(4.55, 28), headMat);
      head.position.set(px + sx, 6.1, pz);
      head.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(head);
    }
    // 鼓钉（两圈金色铆钉）
    const studGeo = new THREE.SphereGeometry(0.22, 8, 8);
    for (const sx of [-1.55, 1.55]) {
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const stud = new THREE.Mesh(studGeo, mats.gold);
        stud.position.set(px + sx, 6.1 + Math.sin(a) * 4.66, pz + Math.cos(a) * 4.66);
        group.add(stud);
      }
    }
    // 鼓锤（小锤）：斜倚在鼓旁
    const mallet = new THREE.Group();
    mallet.position.set(px + 9.6, 0.14, pz - 2.6);
    mallet.rotation.z = -0.42;
    mallet.rotation.y = 0.35;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 8.2, 10), mats.wood);
    handle.position.y = 4.1;
    mallet.add(handle);
    const head = new THREE.Mesh(new THREE.SphereGeometry(1.35, 14, 12), mats.red);
    head.position.y = 8.4;
    head.scale.set(1.15, 1.0, 1.15);
    mallet.add(head);
    for (const yy of [7.95, 8.85]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.12, 8, 18), mats.gold);
      band.rotation.x = Math.PI / 2;
      band.position.y = yy;
      mallet.add(band);
    }
    mallet.traverse((o) => { if (o.isMesh) { o.userData.obstacle = true; extraObstacleMeshes.push(o); } });
    group.add(mallet);
    // 石质底座托架
    addBox(3.2, 0.7, 3.2, px + 10.4, 0.1, pz - 3.0, mats.stoneDark, { obstacle: true });
    // 雕塑铭牌
    const signMat = makeSignMat('鼓韵', 'GUSHAN DRUM · 鼓山公园', { w: 640, h: 220, bg: '#5a1f1a', fg: '#f7e2a8', accent: '#d9a93a', border: 8 });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.25), signMat);
    sign.position.set(px - 6.9, 1.65, pz + 4.6);
    sign.rotation.y = -0.55;
    group.add(sign);
  }

  // ---------- 康养/健身设施区 ----------
  {
    const px = 58, pz = -155;
    addBox(29, 0.08, 21, px, 0.05, pz, mats.rubber, { name: 'GushanFitnessPad' });
    const eq = [];
    // 太极揉推器
    addCyl(0.18, 0.2, 2.4, px - 10, 0.1, pz - 5, mats.blue, 10, { obstacle: true });
    for (const sx of [-0.75, 0.75]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.12, 8, 16), mats.yellow);
      wheel.position.set(px - 10 + sx, 2.0, pz - 5 + 0.25);
      wheel.rotation.y = Math.PI / 2;
      group.add(wheel);
    }
    // 漫步机
    addBox(0.18, 2.1, 0.18, px - 4, 0.1, pz - 5.6, mats.blue, { obstacle: true });
    addBox(0.18, 2.1, 0.18, px - 4, 0.1, pz - 3.6, mats.blue, { obstacle: true });
    addBox(0.18, 0.16, 2.4, px - 4, 2.15, pz - 4.6, mats.blue);
    for (const sz of [-5.2, -4.0]) {
      addBox(0.42, 0.12, 1.0, px - 4, 0.35, pz + sz, mats.yellow);
      addBox(0.1, 1.6, 0.1, px - 4, 0.4, pz + sz + 0.35, mats.dark);
    }
    // 双杠
    for (const sx of [-1.2, 1.2]) {
      addCyl(0.1, 0.1, 1.9, px + 3 + sx, 0.1, pz - 5.6, mats.red, 8, { obstacle: true });
      addCyl(0.1, 0.1, 1.9, px + 3 + sx, 0.1, pz - 3.6, mats.red, 8, { obstacle: true });
      addCyl(0.09, 0.09, 2.6, px + 3 + sx, 2.0, pz - 4.6, mats.stoneDark, 8).rotation.x = Math.PI / 2;
    }
    // 扭腰器
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      addCyl(0.14, 0.16, 1.5, px + 9 + Math.cos(a) * 1.1, 0.1, pz - 4.6 + Math.sin(a) * 1.1, mats.blue, 8, { obstacle: true });
      addCyl(0.42, 0.42, 0.1, px + 9 + Math.cos(a) * 1.1, 1.62, pz - 4.6 + Math.sin(a) * 1.1, mats.yellow, 12);
    }
    // 划船器
    addBox(0.18, 0.18, 2.6, px - 10, 0.5, pz + 3.4, mats.blue, { obstacle: true });
    addBox(0.9, 0.12, 0.7, px - 10, 0.62, pz + 2.6, mats.red);
    addBox(0.1, 1.3, 0.1, px - 10, 0.62, pz + 4.5, mats.dark);
    // 单杠
    for (const sx of [-0.9, 0.9]) addCyl(0.09, 0.09, 2.4, px - 4 + sx, 0.1, pz + 4.2, mats.red, 8, { obstacle: true });
    addCyl(0.09, 0.09, 2.2, px - 4, 2.5, pz + 4.2, mats.stoneDark, 8).rotation.z = Math.PI / 2;
    // 休息长椅
    for (const bx of [px - 12, px + 1]) {
      addBox(2.2, 0.12, 0.55, bx, 0.48, pz + 7.6, mats.wood, { obstacle: true });
      addBox(0.14, 0.48, 0.5, bx - 0.8, 0.1, pz + 7.6, mats.dark);
      addBox(0.14, 0.48, 0.5, bx + 0.8, 0.1, pz + 7.6, mats.dark);
    }
  }

  // ---------- 公厕（中式小屋） ----------
  {
    const px = -82, pz = -118;
    addBox(12.4, 3.4, 8.4, px, 0.05, pz, mats.white, { obstacle: true, name: 'GushanToilet' });
    addBox(13.0, 0.5, 9.0, px, 3.45, pz, mats.roof);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(9.8, 2.0, 4), mats.roof);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(px, 5.2, pz);
    roof.scale.set(1.05, 1, 0.76);
    group.add(roof);
    // 门与窗
    addBox(1.5, 2.3, 0.14, px - 1.8, 0.1, pz + 4.26, mats.woodDark);
    addBox(0.9, 1.1, 0.14, px + 2.6, 1.4, pz + 4.26, mats.blue);
    addBox(0.9, 1.1, 0.14, px + 4.2, 1.4, pz + 4.26, mats.blue);
    const sign = makeSignMat('公厕', 'TOILET', { w: 512, h: 200, bg: '#2b4d6b', fg: '#ffffff', accent: '#ffffff', border: 6 });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.7), sign);
    sm.position.set(px + 0.9, 2.75, pz + 4.3);
    group.add(sm);
    // 洗手台
    addBox(2.4, 0.8, 0.7, px + 0.8, 0.1, pz + 4.7, mats.stoneDark, { obstacle: true });
    addBox(2.6, 0.1, 0.8, px + 0.8, 0.92, pz + 4.7, mats.marble);
  }

  // ---------- 儿童游乐区 ----------
  {
    const px = 96, pz = 132;
    addCyl(13.5, 13.5, 0.09, px, 0.05, pz, mats.sand, 26, { name: 'GushanPlaygroundSand' });
    // 滑梯
    const slide = new THREE.Group();
    slide.position.set(px - 4, 0.12, pz - 2);
    slide.rotation.y = 0.5;
    for (const sx of [-0.9, 0.9]) for (const sz of [-0.9, 0.9]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.16), mats.red);
      p.position.set(sx, 1.2, sz); slide.add(p);
    }
    const plat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 2.2), mats.yellow);
    plat.position.set(0, 2.42, 0); slide.add(plat);
    const chute = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 4.8), mats.blue);
    chute.position.set(0, 1.35, 3.3); chute.rotation.x = 0.48; slide.add(chute);
    for (let i = 0; i < 5; i++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), mats.stoneDark);
      rung.position.set(0, 0.35 + i * 0.42, -1.35 - i * 0.02); slide.add(rung);
    }
    slide.traverse((o) => { if (o.isMesh) { o.userData.obstacle = true; extraObstacleMeshes.push(o); } });
    group.add(slide);
    // 秋千
    const swing = new THREE.Group();
    swing.position.set(px + 5, 0.12, pz - 4);
    swing.rotation.y = -0.4;
    for (const sx of [-1.8, 1.8]) {
      const legA = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.9, 0.14), mats.blue);
      legA.position.set(sx, 1.45, 0.75); legA.rotation.x = 0.42; swing.add(legA);
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.9, 0.14), mats.blue);
      legB.position.set(sx, 1.45, -0.75); legB.rotation.x = -0.42; swing.add(legB);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.14, 0.14), mats.blue);
    bar.position.set(0, 2.85, 0); swing.add(bar);
    for (const sx of [-0.9, 0.9]) {
      for (const sz of [-0.22, 0.22]) {
        const rope = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.7, 0.05), mats.dark);
        rope.position.set(sx + sz * 0.3, 1.95, sz); swing.add(rope);
      }
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.42), mats.yellow);
      seat.position.set(sx, 1.05, 0); swing.add(seat);
    }
    swing.traverse((o) => { if (o.isMesh) { o.userData.obstacle = true; extraObstacleMeshes.push(o); } });
    group.add(swing);
    // 弹簧摇摇乐
    const rideCols = [mats.red, mats.yellow, mats.blue, mats.orange];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.6;
      const rx = px + Math.cos(a) * 8.5, rz = pz + Math.sin(a) * 7.5;
      addCyl(0.14, 0.16, 0.55, rx, 0.12, rz, mats.stoneDark, 8);
      const body = addSphere(0.52, rx, 0.85, rz, rideCols[i], 10, { obstacle: true });
      body.scale.set(1.5, 0.85, 0.85);
      body.rotation.y = -a;
      addSphere(0.3, rx + Math.cos(-a + Math.PI / 2) * 0.75, 1.05, rz + Math.sin(-a + Math.PI / 2) * 0.75, rideCols[i], 8);
    }
  }

  // ---------- 假山瀑布 ----------
  {
    const px = -28, pz = 112;
    const rocks = [
      [0, 0.2, 0, 4.2, 3.4, 3.6], [-2.8, 0.6, 1.2, 2.8, 2.4, 2.6], [2.6, 0.5, 1.0, 2.6, 2.2, 2.4],
      [0.4, 3.6, 0.2, 3.0, 2.4, 2.8], [-1.6, 5.4, 0.4, 1.9, 1.6, 1.8], [1.6, 4.8, -0.2, 1.7, 1.4, 1.6],
      [-3.8, 0.3, -1.0, 2.0, 1.8, 2.0], [3.8, 0.3, -0.8, 2.2, 1.8, 2.0],
    ];
    for (const [ox, oy, oz, sx, sy, sz] of rocks) {
      const geo = new THREE.IcosahedronGeometry(1, 0);
      const m = new THREE.Mesh(geo, Math.abs(ox) > 2 ? mats.rockDark : mats.rock);
      m.position.set(px + ox, oy + sy * 0.5, pz + oz);
      m.scale.set(sx, sy, sz);
      m.rotation.set(ox * 0.3, oy * 0.7, oz * 0.4);
      group.add(m);
    }
    // 瀑布水帘
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), mats.waterFall);
    fall.position.set(px + 0.4, 2.7, pz + 2.7);
    fall.rotation.x = -0.08;
    group.add(fall);
    addCyl(4.2, 4.6, 0.35, px + 0.4, 0.1, pz + 4.2, mats.rockDark, 12, { obstacle: true });
    // 假山说明牌
    const sign = makeSignMat('叠翠飞瀑', 'GUSHAN ROCKERY', { w: 640, h: 200, bg: '#3a4a3a', fg: '#f4f1e8', accent: '#c9c2b2', border: 6 });
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.72), sign);
    sm.position.set(px - 4.6, 1.1, pz + 4.8);
    sm.rotation.y = -0.5;
    group.add(sm);
  }

  // ---------- 观景平台（亲水木栈台） ----------
  {
    const px = -88, pz = 88;
    const deck = addBox(14, 0.28, 9, px, 0.12, pz, mats.wood, { walkable: true, name: 'GushanViewingDeck' });
    deck.userData.surfaceType = 'landmark';
    for (const sx of [-6.6, 6.6]) for (const sz of [-4.2, 4.2]) {
      addCyl(0.18, 0.2, 1.6, px + sx, -0.4, pz + sz, mats.woodDark, 8);
    }
    // 栏杆（东侧临湖）
    for (let i = 0; i <= 6; i++) {
      addBox(0.14, 1.0, 0.14, px + 6.8, 0.4, pz - 4.2 + i * 1.4, mats.woodDark);
    }
    addBox(0.14, 0.12, 9, px + 6.8, 1.35, pz, mats.woodDark);
    addBox(0.14, 0.1, 9, px + 6.8, 0.85, pz, mats.woodDark);
    // 望远镜
    for (const sz of [-2.6, 2.6]) {
      addCyl(0.1, 0.14, 1.15, px + 5.6, 0.4, pz + sz, mats.dark, 8, { obstacle: true });
      const scope = addCyl(0.2, 0.26, 0.9, px + 5.6, 1.58, pz + sz, mats.blue, 10);
      scope.rotation.z = Math.PI / 2 - 0.2;
    }
    // 长椅
    for (const sz of [-2.4, 2.4]) {
      addBox(0.55, 0.12, 2.2, px - 3.8, 0.62, pz + sz, mats.wood, { obstacle: true });
      addBox(0.5, 0.5, 0.14, px - 3.8, 0.4, pz + sz - 0.9, mats.dark);
      addBox(0.5, 0.5, 0.14, px - 3.8, 0.4, pz + sz + 0.9, mats.dark);
    }
  }

  // ---------- 紫藤/木廊架 ----------
  {
    const ax = 88, az = -30, bx = 108, bz = 38;
    const len = Math.hypot(bx - ax, bz - az);
    const ang = Math.atan2(bz - az, bx - ax);
    const nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      const cx = ax + (bx - ax) * t, cz = az + (bz - az) * t;
      for (const side of [-1, 1]) {
        addCyl(0.16, 0.18, 3.2, cx + nx * side * 1.8, 0.06, cz + nz * side * 1.8, mats.woodDark, 8, { obstacle: true });
      }
      const beam = addBox(0.22, 0.24, 4.6, cx, 3.25, cz, mats.wood);
      beam.rotation.y = -ang + Math.PI / 2;
    }
    // 顶部格栅与藤蔓
    for (let i = 0; i < 12; i++) {
      const t = (i + 0.5) / 12;
      const cx = ax + (bx - ax) * t, cz = az + (bz - az) * t;
      const slat = addBox(0.14, 0.12, 5.0, cx, 3.5, cz, mats.woodDark);
      slat.rotation.y = -ang + Math.PI / 2;
    }
    for (let i = 0; i < 10; i++) {
      const t = (i + 0.5) / 10;
      const cx = ax + (bx - ax) * t, cz = az + (bz - az) * t;
      const vine = addSphere(1.15 + (i % 3) * 0.25, cx + nx * ((i % 2) ? 1.2 : -1.1), 3.75, cz + nz * ((i % 2) ? 1.2 : -1.1), i % 3 === 0 ? mats.leafLight : mats.leaf, 8);
      vine.scale.set(1.25, 0.45, 1.25);
    }
    // 廊下长椅
    for (const t of [0.25, 0.7]) {
      const cx = ax + (bx - ax) * t, cz = az + (bz - az) * t;
      const bench = addBox(0.55, 0.12, 2.4, cx + nx * 1.1, 0.48, cz + nz * 1.1, mats.wood, { obstacle: true });
      bench.rotation.y = -ang + Math.PI / 2;
    }
  }

  // ---------- 入口广场与标识 ----------
  const entrancePlazas = [
    { x: 4, z: -186, w: 26, d: 14, rot: 0, text: '鼓山公园', sub: 'GUSHAN PARK · 南入口' },
    { x: 36, z: 186, w: 24, d: 12, rot: Math.PI, text: '鼓山公园', sub: 'GUSHAN PARK · 北入口' },
    { x: -120, z: 11, w: 16, d: 20, rot: Math.PI / 2, text: '鼓山公园', sub: 'GUSHAN PARK · 西入口' },
  ];
  for (const ep of entrancePlazas) {
    addBox(ep.w, 0.12, ep.d, ep.x, 0.08, ep.z, mats.stone, { name: 'GushanEntrancePlaza' });
    // 入口石牌坊
    const gate = new THREE.Group();
    gate.position.set(ep.x, 0.1, ep.z);
    gate.rotation.y = ep.rot;
    for (const sx of [-4.6, 4.6]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.75, 5.0, 0.75), mats.marble);
      col.position.set(sx, 2.5, 0); col.userData.obstacle = true; extraObstacleMeshes.push(col); gate.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.35, 1.0), mats.stoneDark);
      cap.position.set(sx, 5.15, 0); gate.add(cap);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.5, 0.9), mats.marble);
    beam.position.set(0, 5.2, 0); gate.add(beam);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.35, 1.2), mats.roof);
    topBeam.position.set(0, 5.72, 0); gate.add(topBeam);
    const signMat = makeSignMat(ep.text, ep.sub, { w: 1024, h: 240, bg: '#3a2418', fg: '#f7e2a8', accent: '#d9a93a', border: 10 });
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.9), signMat);
    signMesh.position.set(0, 4.2, 0.48);
    gate.add(signMesh);
    const signBack = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.9), signMat);
    signBack.position.set(0, 4.2, -0.48);
    signBack.rotation.y = Math.PI;
    gate.add(signBack);
    group.add(gate);
    // 入口花坛
    for (const sx of [-8.5, 8.5]) {
      addBox(3.2, 0.45, 2.2, ep.x + Math.cos(ep.rot) * sx, 0.12, ep.z - Math.sin(ep.rot) * sx, mats.stoneDark, { obstacle: true });
    }
  }

  // 公园导览图与指示牌
  {
    const mapMat = makeSignMat('鼓山公园导览图', 'GUSHAN PARK MAP · 人工湖 / 鼓山亭 / 康养区 / 儿童游乐', { w: 1024, h: 512, bg: '#2f4f3f', fg: '#f4f1e8', accent: '#e8c46a', border: 8 });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), mapMat);
    board.position.set(14, 2.0, -178);
    board.rotation.y = 0.25;
    group.add(board);
    addBox(3.9, 2.5, 0.22, 14, 0.15, -178.14, mats.woodDark, { obstacle: true }).rotation.y = 0.25;
    // 指路牌
    const dirMat = makeSignMat('环湖步道 · 鼓山亭 · 观景台', 'LAKESIDE TRAIL', { w: 800, h: 200, bg: '#2b4d6b', fg: '#ffffff', accent: '#ffffff', border: 6 });
    const dir = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), dirMat);
    dir.position.set(-96, 2.35, 2);
    dir.rotation.y = 0.8;
    group.add(dir);
    addCyl(0.08, 0.1, 2.4, -96, 0.06, 2, mats.woodDark, 8, { obstacle: true });
  }

  // ---------- 景观灯 ----------
  const lampPts = [];
  for (let i = 0; i < 44; i += 4) {
    const a = (i / 44) * Math.PI * 2;
    const lx = -8 + Math.cos(a) * 88, lz = 25 + Math.sin(a) * 104;
    lampPts.push([lx, lz]);
  }
  lampPts.push([-2, -128], [2, -168], [18, 152], [32, 178], [-110, 18], [88, -18], [-78, -88], [34, -118], [86, 106], [-46, 106], [-84, 66]);
  const lampGeoPole = new THREE.CylinderGeometry(0.09, 0.13, 3.0, 8);
  const lampGeoBody = new THREE.CylinderGeometry(0.3, 0.36, 0.52, 6);
  const lampGeoCap = new THREE.ConeGeometry(0.46, 0.32, 6);
  for (const [lx, lz] of lampPts) {
    addMesh(lampGeoPole, mats.dark, lx, 1.56, lz, { obstacle: true });
    addMesh(lampGeoBody, glowMat, lx, 3.25, lz);
    addMesh(lampGeoCap, mats.dark, lx, 3.67, lz);
  }
  // 大鼓与亭前地灯
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addCyl(0.16, 0.2, 0.24, -112 + Math.cos(a) * 14.5, 0.12, 58 + Math.sin(a) * 14.5, glowWarm, 8);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addCyl(0.14, 0.18, 0.22, 70 + Math.cos(a) * 8.6, 0.1, -72 + Math.sin(a) * 8.6, glowWarm, 8);
  }

  // ---------- 长椅与垃圾桶 ----------
  const benchPts = [
    [-6, -76, 0], [40, 40, 1.4], [-48, 60, -0.8], [66, 48, 2.2], [-58, -18, 1.2], [12, 108, -0.4],
    [-96, 36, 1.5], [78, -42, 0.4], [18, -112, 0.2], [68, 100, -1.1], [-46, -92, 1.1], [24, 142, 0.6],
  ];
  for (const [bx, bz, ry] of benchPts) {
    const b = new THREE.Group();
    b.position.set(bx, 0.1, bz); b.rotation.y = ry;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.55), mats.wood); seat.position.set(0, 0.48, 0); seat.userData.obstacle = true; extraObstacleMeshes.push(seat); b.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 0.1), mats.wood); back.position.set(0, 0.82, -0.26); b.add(back);
    for (const sx of [-0.8, 0.8]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.5), mats.dark); leg.position.set(sx, 0.24, 0); b.add(leg);
    }
    group.add(b);
  }
  for (const [tx, tz] of [[-10, -160], [30, -140], [-70, -60], [80, 30], [56, 112], [-70, 30]]) {
    addCyl(0.36, 0.3, 0.9, tx, 0.08, tz, mats.dark, 10, { obstacle: true });
    addCyl(0.42, 0.42, 0.1, tx, 0.98, tz, mats.woodDark, 10);
  }

  // ---------- 花境与景观树 ----------
  const flowerMats = [
    new THREE.MeshStandardMaterial({ color: 0xe85d75, roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: 0xb47ad9, roughness: 0.8 }),
  ];
  const flowerGeo = new THREE.SphereGeometry(0.22, 6, 6);
  const flowerBeds = [
    [4, -176, 10, 2.6], [36, 178, 9, 2.4], [-118, 3, 2.4, 8], [-112, 44, 6, 3], [70, -58, 7, 2.6],
    [58, -142, 8, 2.2], [96, 122, 8, 2.4], [-28, 100, 7, 2.2], [-88, 80, 6, 2.2], [20, 130, 8, 2.4], [-70, -108, 6, 2.2],
  ];
  for (const [fx, fz, fw, fd] of flowerBeds) {
    addBox(fw, 0.28, fd, fx, 0.09, fz, mats.soil, { name: 'GushanFlowerBed' });
    addBox(fw + 0.3, 0.16, fd + 0.3, fx, 0.02, fz, mats.stoneDark);
    const n = Math.round(fw * fd * 0.8);
    for (let i = 0; i < n; i++) {
      const hx = (Math.sin(i * 12.9898 + fx) * 43758.5453) % 1;
      const hz = (Math.sin(i * 78.233 + fz) * 12543.123) % 1;
      const px = fx + (Math.abs(hx) - 0.5) * (fw - 0.8);
      const pz = fz + (Math.abs(hz) - 0.5) * (fd - 0.8);
      const fm = new THREE.Mesh(flowerGeo, flowerMats[i % flowerMats.length]);
      fm.position.set(px, 0.48, pz);
      fm.scale.setScalar(0.8 + (i % 5) * 0.12);
      group.add(fm);
    }
  }
  // 手工景观树（紫荆 + 香樟），分布在广场、湖岸与亭旁
  const featureTrees = [
    [-108, 74, 1.15, 'b'], [-126, 34, 1.0, 'g'], [-100, 42, 0.95, 'b'], [-90, 62, 1.1, 'b'],
    [64, -56, 1.15, 'b'], [82, -70, 1.05, 'g'], [76, -88, 0.95, 'b'],
    [44, -146, 1.0, 'g'], [72, -156, 1.05, 'b'], [58, -170, 0.95, 'g'],
    [96, 118, 1.05, 'g'], [110, 140, 1.1, 'b'], [82, 142, 0.95, 'b'],
    [-28, 130, 1.1, 'g'], [-44, 118, 0.95, 'b'], [-10, 122, 1.0, 'g'],
    [-104, 92, 1.0, 'b'], [-78, 98, 0.95, 'g'],
    [12, -172, 1.05, 'b'], [28, 174, 1.0, 'g'], [-112, 16, 1.0, 'b'],
    [86, 0, 1.0, 'g'], [102, 22, 0.95, 'b'], [34, 56, 0.95, 'g'], [-32, -46, 1.0, 'g'],
  ];
  for (const [tx, tz, sc, type] of featureTrees) {
    const tree = new THREE.Group();
    tree.position.set(tx, 0.1, tz);
    tree.scale.setScalar(sc);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.6, 8), mats.trunk);
    trunk.position.y = 1.8; trunk.userData.obstacle = true; extraObstacleMeshes.push(trunk); tree.add(trunk);
    const crownMat = type === 'b' ? mats.bauhinia : mats.leaf;
    const crownMat2 = type === 'b' ? mats.bauhiniaLight : mats.leafLight;
    const blobs = [[0, 4.6, 0, 2.5], [-1.5, 4.1, 0.6, 1.9], [1.5, 4.2, -0.5, 1.8], [0.2, 5.6, 0.3, 1.7], [-0.6, 4.4, -1.4, 1.6]];
    blobs.forEach(([bx, by, bz, br], i) => {
      const blob = new THREE.Mesh(new THREE.SphereGeometry(br, 9, 8), i % 2 ? crownMat2 : crownMat);
      blob.position.set(bx, by, bz);
      blob.scale.y = 0.82;
      tree.add(blob);
    });
    group.add(tree);
  }
  // 湖岸灌木丛
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + 0.15;
    const r = 1.2 + (i % 3) * 0.04;
    const sx = LAKE.x + Math.cos(a) * LAKE.rx * r, sz = LAKE.z + Math.sin(a) * LAKE.rz * r;
    if (isGushanParkCrafted(CX + sx, CZ + sz)) continue;
    const bush = addSphere(0.75 + (i % 4) * 0.14, sx, 0.55, sz, i % 3 === 0 ? mats.leafLight : mats.leaf, 8);
    bush.scale.y = 0.72;
  }
  // 入口挡车石球
  for (const ep of entrancePlazas) {
    for (let i = -1; i <= 1; i++) {
      const ox = Math.cos(ep.rot) * 0 + i * 1.6, oz = (ep.d / 2 + 1.2) * (ep.rot === Math.PI ? -1 : 1);
      // 简化：沿广场外沿摆放
      const sx = ep.x + (ep.rot === Math.PI / 2 ? ep.w / 2 + 1.0 : ox);
      const sz = ep.z + (ep.rot === Math.PI / 2 ? i * 1.6 : oz);
      addSphere(0.36, sx, 0.42, sz, mats.stoneDark, 10, { obstacle: true });
    }
  }

  group.userData.walkableMeshes = walkableMeshes;
  group.userData.extraObstacleMeshes = extraObstacleMeshes;
  group.userData.teleportPos = { x: CX + 4, y: groundY, z: CZ - 176, yaw: 0 };
  return group;
}
