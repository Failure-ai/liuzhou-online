import * as THREE from 'three';

/**
 * 阳和立交桥（原静兰立交）：参考柳州阳和立交“十字形、两层全互通、蝴蝶展翅”的实景特征，
 * 将静兰大桥—泉南高速主线改造为双层高架（双幅桥面、桥墩、防撞墙、标线、路灯、龙门指示牌），
 * 四个苜蓿叶匝道内侧补充绿地、洋紫荆花树、花境与导向标识，形成完整的全互通立交景观。
 * 主线原 OSM 路段已在 geometry.json 中标记 customInterchange，由本层统一渲染与碰撞注册。
 */

const PATHS = [
  [[6131, 1041], [6428, 1228], [6510, 1280], [6532, 1295], [6745, 1430], [7267, 1751]],
  [[6140, 1023], [6439, 1212], [6515, 1261], [6541, 1277], [7052, 1603], [7151, 1662], [7254, 1716]],
];
const CROSS_PT = [6480, 1248];
const HUMP_H = 8.6;
const DECK_W = 11.0;
const DECK_DEPTH = 1.15;
const BARRIER_W = 0.36;
const BARRIER_H = 1.12;

// 四个苜蓿叶环道：由地面路口起步，平滑爬升并入主线高架对应车行道
const LOOP_RAMPS = [
  { id: 'nw', path: [[6406.2, 1191], [6385.5, 1155.7], [6379.7, 1132], [6383.2, 1105.6], [6395.3, 1084.9], [6415.3, 1069.5], [6438.7, 1062.1], [6463.5, 1064], [6486.1, 1074.8], [6501.9, 1094.2], [6510.6, 1115.9], [6511.4, 1136.5], [6496.4, 1186.2]] },
  { id: 'ne', path: [[6507.3, 1207.5], [6529.4, 1178], [6554.6, 1157.6], [6580.8, 1151.6], [6604.7, 1154.4], [6627, 1165.2], [6641.7, 1182.7], [6648.8, 1203.3], [6648.8, 1231], [6639.1, 1257.2], [6617.3, 1277.3], [6591.3, 1285], [6540.9, 1277.1]] },
  { id: 'sw', path: [[6531.9, 1295.1], [6563.9, 1333.3], [6571.3, 1353.1], [6571.6, 1376.9], [6563.8, 1398.5], [6546.5, 1420.1], [6524.2, 1432.1], [6496.7, 1433], [6471.2, 1423.2], [6450.5, 1403], [6440.6, 1376.4], [6440.1, 1351.5], [6453, 1308.6]] },
  { id: 'se', path: [[6441.3, 1287.7], [6404.8, 1329], [6392.3, 1336.4], [6381.9, 1339.4], [6358, 1339.9], [6331, 1332.5], [6312.3, 1315.7], [6301.9, 1294.4], [6299.7, 1268.6], [6306.5, 1245.2], [6321.2, 1225.3], [6341.1, 1214.2], [6366.7, 1209.8], [6402.8, 1211.8]] },
  // 外围长分支：同样并入主线，避免地面辅路与高架/护栏重叠
  { id: 'west-a', path: [[6643.1, 903.4], [6616.9, 939.8], [6581, 983.1], [6534.6, 1010.9], [6520.7, 1017.2], [6311.4, 1073.2], [6266.2, 1075.5], [6243.6, 1070.9], [6206.2, 1056.4], [6140.4, 1022.6]] },
  { id: 'west-b', path: [[6131.4, 1040.8], [6206.2, 1109.3], [6217.9, 1123.1], [6240.8, 1163], [6252.4, 1195.9], [6309.2, 1405.3], [6315.9, 1436.9], [6316.3, 1471.5], [6310.6, 1515.7], [6297.3, 1556.6]] },
  { id: 'ne-out', path: [[6820.9, 1455.4], [6805, 1436.3], [6754.4, 1401.4], [6731, 1379.6], [6713.6, 1354.6], [6700, 1315.4], [6638, 1072.7], [6632.5, 1037.4], [6635.2, 1003], [6643.9, 966.6], [6659.0, 921.4]] },
  { id: 'se-out', path: [[6297.3, 1556.6], [6347, 1533.2], [6370.8, 1508.1], [6397.4, 1487.4], [6435.5, 1472.7], [6628.4, 1422.2], [6659.7, 1417.2], [6688.6, 1418.8], [6721.8, 1428.1], [6756.1, 1444.4], [6786.4, 1463], [6812.8, 1470.1]] },
  { id: 'east-a', path: [[7405.4, 1541.8], [7397.4, 1537.7], [7367.2, 1575.7], [7343.4, 1599.5], [7314.9, 1620.7], [7281.7, 1638], [7240.2, 1651.3], [7196.6, 1654.8], [7155.5, 1652.2], [7052.4, 1602.8]] },
  { id: 'east-b', path: [[7100.1, 1648.1], [7117.3, 1671], [7142.4, 1718.1], [7149.5, 1746.4], [7151.1, 1787.2], [7142.4, 1864.5], [7125.6, 1969.6], [7100.5, 2076.8], [7028.9, 2282.7], [7006.0, 2380.1]] },
];

// 四个苜蓿叶环道内侧绿地（中心 + 半径）
const LOOP_GREENS = [
  [6446, 1124, 44],
  [6574, 1217, 44],
  [6506, 1372, 44],
  [6348, 1276, 44],
];
// 古亭大道（下穿主路）折线，用于桥墩避让
const GUTING_RD = [[6643, 903], [6496, 1186], [6467, 1239], [6297, 1557]];
const GUTING_HALF = 9.5;

function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az; const l2 = dx * dx + dz * dz;
  let t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
function distToPolyline(x, z, pts) {
  let m = 1e9;
  for (let i = 0; i < pts.length - 1; i++) m = Math.min(m, segDist(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]));
  return m;
}
function makeSignMat(lines, { w = 1024, h = 420, bg = '#16613a', fg = '#ffffff', accent = '#f2e6b8', border = 14, sub = '' } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accent; ctx.lineWidth = border;
  ctx.strokeRect(border / 2 + 6, border / 2 + 6, w - border - 12, h - border - 12);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = fg;
  const n = lines.length;
  lines.forEach((line, i) => {
    const fs = n > 1 ? Math.round(h * 0.33) : Math.round(h * 0.46);
    ctx.font = `900 ${fs}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.fillText(line, w / 2, h * ((i + 0.5) / n) * (sub ? 0.84 : 1) + (sub ? 0 : 0));
  });
  if (sub) {
    ctx.font = `700 ${Math.round(h * 0.14)}px "Microsoft YaHei", "PingFang SC", sans-serif`;
    ctx.fillStyle = accent;
    ctx.fillText(sub, w / 2, h * 0.9);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex });
}
function makeChevronMat() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = '#22262b';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    const x0 = 30 + i * 72;
    ctx.moveTo(x0, 24); ctx.lineTo(x0 + 42, 24); ctx.lineTo(x0 + 92, 96); ctx.lineTo(x0 + 42, 168); ctx.lineTo(x0, 168); ctx.lineTo(x0 + 50, 96); ctx.closePath(); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
}

function resamplePath(ctrl, step = 6) {
  const curve = new THREE.CatmullRomCurve3(ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.22);
  const len = curve.getLength();
  const n = Math.max(8, Math.ceil(len / step));
  const pts = [];
  let acc = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    if (i > 0) acc += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
    pts.push({ x: p.x, z: p.z, tx: tan.x, tz: tan.z, nx: -tan.z, nz: tan.x, s: acc, t });
  }
  return { pts, len: acc };
}

export function createYangheInterchange({ mapCtx, collision, roadShared } = {}) {
  const group = new THREE.Group();
  group.name = 'YangheInterchange';
  const waterY = Number.isFinite(mapCtx?.waterY) ? mapCtx.waterY : -5.0;
  const extraObstacleMeshes = [];
  const walkableMeshes = [];
  const groundAt = (x, z) => (mapCtx?.sampleHeight ? mapCtx.sampleHeight(x, z) : -2.2);
  const groundFootprint = roadShared?.groundFootprint || null;
  const roadClearance = (x, z, r = 18) => {
    if (!groundFootprint || typeof groundFootprint.clearanceToOther !== 'function') return 99;
    return groundFootprint.clearanceToOther(x, z, -1, -999, 1, r);
  };

  const mats = {
    asphalt: new THREE.MeshStandardMaterial({ color: 0x2b2f35, roughness: 0.94 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xd8d4c8, roughness: 0.92, side: THREE.DoubleSide }),
    concreteDark: new THREE.MeshStandardMaterial({ color: 0xb3aea0, roughness: 0.94, side: THREE.DoubleSide }),
    barrier: new THREE.MeshStandardMaterial({ color: 0xe8e5dc, roughness: 0.9, side: THREE.DoubleSide }),
    steel: new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.6, metalness: 0.35 }),
    grass: new THREE.MeshStandardMaterial({ color: 0x5fa35a, roughness: 0.95 }),
    grassDark: new THREE.MeshStandardMaterial({ color: 0x4f8f4d, roughness: 0.95 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x6b543c, roughness: 0.98 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.92 }),
    bauhinia: new THREE.MeshStandardMaterial({ color: 0xf29ac0, roughness: 0.85 }),
    bauhiniaLight: new THREE.MeshStandardMaterial({ color: 0xf7bdd4, roughness: 0.85 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x4f8a4b, roughness: 0.92 }),
    shrub: new THREE.MeshStandardMaterial({ color: 0x5c9a55, roughness: 0.92 }),
  };
  const markYellow = new THREE.MeshBasicMaterial({ color: 0xe8c84a });
  const markWhite = new THREE.MeshBasicMaterial({ color: 0xf2f2f2 });
  const glowLamp = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });

  const addMesh = (geo, mat, x, y, z, opts = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (opts.rotY) m.rotation.y = opts.rotY;
    if (opts.name) m.name = opts.name;
    if (opts.obstacle) { m.userData.obstacle = true; extraObstacleMeshes.push(m); }
    if (opts.walkable) { m.userData.walkable = true; m.userData.surfaceType = 'bridge'; walkableMeshes.push(m); }
    group.add(m);
    return m;
  };

  // 沿桥面中心线生成带高程的断面
  function makeDeckProfile(ctrl) {
    const { pts, len } = resamplePath(ctrl, 6);
    // 找到与下穿交叉点最近的位置
    let sCross = len * 0.5, best = 1e9;
    for (const p of pts) {
      const d = Math.hypot(p.x - CROSS_PT[0], p.z - CROSS_PT[1]);
      if (d < best) { best = d; sCross = p.s; }
    }
    const half = Math.min(sCross, len - sCross) * 0.94;
    for (const p of pts) {
      const gy = groundAt(p.x, p.z);
      const d = Math.abs(p.s - sCross);
      const hump = d < half ? HUMP_H * 0.5 * (1 + Math.cos((Math.PI * d) / half)) : 0;
      p.y = gy + 0.05 + hump;
      p.ground = gy;
    }
    return { pts, len, sCross, half };
  }
  const profiles = PATHS.map(makeDeckProfile);
  const dummy = new THREE.Object3D();
  const sampleAtS = (prof, s) => {
    const pts = prof.pts;
    const sc = Math.max(0, Math.min(prof.len, s));
    let lo = 0, hi = pts.length - 1;
    while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (pts[mid].s <= sc) lo = mid; else hi = mid; }
    const a = pts[lo], b = pts[hi];
    const span = b.s - a.s || 1;
    const k = Math.max(0, Math.min(1, (sc - a.s) / span));
    return {
      x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: a.y + (b.y - a.y) * k,
      tx: a.tx + (b.tx - a.tx) * k, tz: a.tz + (b.tz - a.tz) * k,
      nx: a.nx + (b.nx - a.nx) * k, nz: a.nz + (b.nz - a.nz) * k,
      ground: a.ground + (b.ground - a.ground) * k, s: sc,
    };
  };

  // 计算主线中心线到点的最近距离，用于匝道并入裁剪
  const distToMainline = (x, z) => {
    let best = 1e9;
    for (const prof of profiles) {
      for (const p of prof.pts) {
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < best) best = d;
      }
    }
    return best;
  };

  // ---------- 苜蓿叶匝道剖面：地面起步，线性爬升并入主线高架 ----------
  const rampProfiles = [];
  const rampPaths = [];
  const rampOpenings = profiles.map(() => ({ '-1': [], '1': [] }));
  for (const def of LOOP_RAMPS) {
    const raw = def.path;
    const p0 = raw[0], p1 = raw[raw.length - 1];
    const nearFirst = distToMainline(p0[0], p0[1]);
    const nearLast = distToMainline(p1[0], p1[1]);
    const ordered = nearFirst <= nearLast ? raw.slice() : raw.slice().reverse();
    const mainEnd = ordered[0];
    const groundEnd = ordered[ordered.length - 1];
    // 最近主线断面
    let bestPi = 0, bestP = profiles[0].pts[0], bestD = 1e9;
    for (let pi = 0; pi < profiles.length; pi++) {
      for (const p of profiles[pi].pts) {
        const d = Math.hypot(p.x - mainEnd[0], p.z - mainEnd[1]);
        if (d < bestD) { bestD = d; bestPi = pi; bestP = p; }
      }
    }
    // 用匝道离开主线方向判断并入哪一侧，避免端点正好落在中心线时法向不确定
    const probe = ordered[Math.min(ordered.length - 1, 2)];
    const sideDot = (probe[0] - bestP.x) * bestP.nx + (probe[1] - bestP.z) * bestP.nz;
    const mergeSide = sideDot >= 0 ? 1 : -1;
    const edgeOff = DECK_W / 2 + 0.55;
    const mergePt = [bestP.x + bestP.nx * mergeSide * edgeOff, bestP.z + bestP.nz * mergeSide * edgeOff];

    // 匝道靠近主线的部分向外推离主线，保持平行贴边并入，避免匝道护栏压到主线桥面
    const minMainD = DECK_W / 2 + 3.4 + 1.4;
    const trimmed = [mergePt];
    for (let i = 1; i < ordered.length; i++) {
      const [x, z] = ordered[i];
      let nx = x, nz = z;
      let nearP = null, nearD = 1e9;
      for (const prof of profiles) {
        for (const p of prof.pts) {
          const d = Math.hypot(p.x - x, p.z - z);
          if (d < nearD) { nearD = d; nearP = p; }
        }
      }
      if (nearD < minMainD) {
        let dx = x - nearP.x, dz = z - nearP.z;
        const dl = Math.hypot(dx, dz);
        if (dl < 0.5) { dx = nearP.nx * mergeSide; dz = nearP.nz * mergeSide; }
        else { dx /= dl; dz /= dl; }
        nx = nearP.x + dx * minMainD;
        nz = nearP.z + dz * minMainD;
      }
      const last = trimmed[trimmed.length - 1];
      if (Math.hypot(nx - last[0], nz - last[1]) < 2.0) continue;
      trimmed.push([nx, nz]);
    }
    if (trimmed.length < 3) continue;
    // 确保末端保留地面接点
    const tail = trimmed[trimmed.length - 1];
    if (Math.hypot(tail[0] - groundEnd[0], tail[1] - groundEnd[1]) > 1.0) {
      trimmed.push([groundEnd[0], groundEnd[1]]);
    }

    const curve = new THREE.CatmullRomCurve3(
      trimmed.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.16
    );
    const len = curve.getLength();
    const n = Math.max(12, Math.ceil(len / 5));
    const pts = [];
    let acc = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      if (i > 0) acc += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
      pts.push({ x: p.x, z: p.z, tx: tan.x, tz: tan.z, nx: -tan.z, nz: tan.x, s: acc, t });
    }
    const groundY = groundAt(groundEnd[0], groundEnd[1]) + 0.18;
    const deckY = bestP.y - 0.02;
    const total = acc || 1;
    for (const p of pts) {
      // 距地面端越近越低，并入端与主线桥面齐平
      const u = 1 - p.s / total;
      p.y = Math.max(groundY + (deckY - groundY) * u, groundAt(p.x, p.z) + 0.22);
      p.ground = groundAt(p.x, p.z);
    }
    pts[0].y = deckY;
    pts[pts.length - 1].y = groundY;
    // 匝道护栏：主线桥面范围内、地面路口范围内都不立护栏，避免压到主线和下穿道路
    let mergeOpenS = 0;
    const mainOpenDist = DECK_W / 2 + 3.4 + 0.8;
    for (const p of pts) {
      if (distToMainline(p.x, p.z) > mainOpenDist) { mergeOpenS = p.s + 2; break; }
    }
    const barrierOk = pts.map((p) => p.s >= mergeOpenS && p.s <= total - 8 && roadClearance(p.x, p.z, 12) > 4.5);
    const prof = {
      id: def.id, pts, len: total, halfW: 3.4, deckY, groundY,
      mergeProfile: bestPi, mergeS: bestP.s, mergeSide, barrierOk,
    };
    rampProfiles.push(prof);
    rampPaths.push(ordered);
    // 匝道在主线附近并行/并入的整段主线护栏都要开口，不能只开并入点附近
    let openS0 = bestP.s, openS1 = bestP.s;
    for (const p of pts) {
      let nearP = null, nearD = 1e9;
      for (const q of profiles[bestPi].pts) {
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < nearD) { nearD = d; nearP = q; }
      }
      if (nearD < 16) {
        if (nearP.s < openS0) openS0 = nearP.s;
        if (nearP.s > openS1) openS1 = nearP.s;
      }
    }
    rampOpenings[bestPi][String(mergeSide)].push([openS0, openS1]);
  }

  // ---------- 带状几何构建 ----------
  function buildTopRibbon(pts, halfW, yOff, mat, name, opts = {}) {
    const pos = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const y = p.y + yOff;
      pos.push(p.x - p.nx * halfW, y, p.z - p.nz * halfW, p.x + p.nx * halfW, y, p.z + p.nz * halfW);
      if (i < pts.length - 1) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.name = name || '';
    if (opts.walkable) { m.userData.walkable = true; m.userData.surfaceType = 'bridge'; walkableMeshes.push(m); }
    if (opts.obstacle) { m.userData.obstacle = true; extraObstacleMeshes.push(m); }
    group.add(m);
    return m;
  }
  function buildSideStrips(pts, halfW, yTopOff, yBotOff, mat, name) {
    const pos = [], idx = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const yT = p.y + yTopOff, yB = p.y + yBotOff;
      // 左、右两侧各 2 点
      pos.push(p.x - p.nx * halfW, yT, p.z - p.nz * halfW, p.x - p.nx * halfW, yB, p.z - p.nz * halfW);
      pos.push(p.x + p.nx * halfW, yT, p.z + p.nz * halfW, p.x + p.nx * halfW, yB, p.z + p.nz * halfW);
      if (i < pts.length - 1) {
        const a = i * 4, b = a + 1, c = a + 2, d = a + 3, e = a + 4, f = a + 5, g = a + 6, h = a + 7;
        idx.push(a, b, e, b, f, e, c, g, d, d, g, h);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.name = name || '';
    group.add(m);
    return m;
  }
  function buildBarrier(pts, lateral, thickness, height, mat, name, skipAtS = null) {
    const pos = [], idx = [];
    const hw = thickness / 2;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const cx = p.x + p.nx * lateral, cz = p.z + p.nz * lateral;
      const y0 = p.y, y1 = p.y + height;
      const inX = cx - p.nx * hw, inZ = cz - p.nz * hw, outX = cx + p.nx * hw, outZ = cz + p.nz * hw;
      // 顶面 2 点、内侧面 2 点、外侧面 2 点
      pos.push(inX, y1, inZ, outX, y1, outZ);
      pos.push(inX, y0, inZ, inX, y1, inZ);
      pos.push(outX, y0, outZ, outX, y1, outZ);
      if (i < pts.length - 1 && !(skipAtS && (skipAtS(p.s) || skipAtS(pts[i + 1].s)))) {
        const a = i * 6, e = a + 6;
        // 顶面
        idx.push(a, a + 1, e, a + 1, e + 1, e);
        // 内侧面
        idx.push(a + 2, a + 3, e + 2, a + 3, e + 3, e + 2);
        // 外侧面
        idx.push(a + 4, e + 4, a + 5, a + 5, e + 4, e + 5);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.name = name || '';
    m.userData.obstacle = true;
    extraObstacleMeshes.push(m);
    group.add(m);
    return m;
  }
  function buildMarkings(pts, lateral, width, mat, { dash = false, period = 12, duty = 0.42 } = {}) {
    const pos = [], idx = [];
    let vi = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const sMid = (p0.s + p1.s) * 0.5;
      if (dash && (sMid % period) > period * duty) continue;
      const hw = width / 2;
      const c0x = p0.x + p0.nx * lateral, c0z = p0.z + p0.nz * lateral;
      const c1x = p1.x + p1.nx * lateral, c1z = p1.z + p1.nz * lateral;
      pos.push(
        c0x - p0.nx * hw, p0.y + 0.035, c0z - p0.nz * hw, c0x + p0.nx * hw, p0.y + 0.035, c0z + p0.nz * hw,
        c1x - p1.nx * hw, p1.y + 0.035, c1z - p1.nz * hw, c1x + p1.nx * hw, p1.y + 0.035, c1z + p1.nz * hw
      );
      idx.push(vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2);
      vi += 4;
    }
    if (!pos.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    group.add(m);
    return m;
  }

  // ---------- 1) 双幅主线高架桥面 ----------
  for (let pi = 0; pi < profiles.length; pi++) {
    const { pts } = profiles[pi];
    buildTopRibbon(pts, DECK_W / 2, 0, mats.asphalt, `YangheDeckTop_${pi}`, { walkable: true });
    buildTopRibbon(pts, DECK_W / 2, -DECK_DEPTH, mats.concreteDark, `YangheDeckBottom_${pi}`);
    buildSideStrips(pts, DECK_W / 2, 0, -DECK_DEPTH, mats.concrete, `YangheDeckSides_${pi}`);
    // 防撞墙（匝道并入处留出开口，保证分支真正接上主线）
    const mainLen = pts[pts.length - 1].s;
    for (const side of [-1, 1]) {
      const opens = rampOpenings[pi][String(side)] || [];
      const isOpen = (s) => opens.some((o) => Array.isArray(o) ? (s > o[0] - 12 && s < o[1] + 12) : Math.abs(s - o) < 34);
      const skipAtS = (s) => s < 24 || s > mainLen - 24 || isOpen(s);
      buildBarrier(pts, side * (DECK_W / 2 - BARRIER_W / 2), BARRIER_W, BARRIER_H, mats.barrier, `YangheBarrier_${pi}_${side}`, skipAtS);
    }
    // 标线：双黄线 + 车道虚线 + 边线
    buildMarkings(pts, -0.16, 0.14, markYellow);
    buildMarkings(pts, 0.16, 0.14, markYellow);
    buildMarkings(pts, -2.72, 0.15, markWhite, { dash: true, period: 12, duty: 0.42 });
    buildMarkings(pts, 2.72, 0.15, markWhite, { dash: true, period: 12, duty: 0.42 });
    buildMarkings(pts, -5.05, 0.15, markWhite);
    buildMarkings(pts, 5.05, 0.15, markWhite);
  }

  // ---------- 1.5) 双幅主线中央分隔带（连接两幅桥面，避免中间悬空并形成绿化中分带） ----------
  {
    const sCommon = Math.min(profiles[0].len, profiles[1].len);
    const STEP = 8;
    const stations = [];
    for (let s = 0; s <= sCommon; s += STEP) {
      const p1 = sampleAtS(profiles[0], s);
      const p2 = sampleAtS(profiles[1], s);
      const dx = p2.x - p1.x, dz = p2.z - p1.z;
      const d1 = dx * p1.nx + dz * p1.nz;
      const d2 = -dx * p2.nx - dz * p2.nz;
      const side1 = d1 >= 0 ? 1 : -1, side2 = d2 >= 0 ? 1 : -1;
      const e1 = [p1.x + p1.nx * side1 * (DECK_W / 2 - 0.06), p1.z + p1.nz * side1 * (DECK_W / 2 - 0.06)];
      const e2 = [p2.x + p2.nx * side2 * (DECK_W / 2 - 0.06), p2.z + p2.nz * side2 * (DECK_W / 2 - 0.06)];
      stations.push({ e1, e2, y: (p1.y + p2.y) * 0.5 - 0.06, gap: Math.hypot(e1[0] - e2[0], e1[1] - e2[1]), p1, p2 });
    }
    const topPos = [], topIdx = [], botPos = [], botIdx = [];
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      topPos.push(st.e1[0], st.y, st.e1[1], st.e2[0], st.y, st.e2[1]);
      botPos.push(st.e1[0], st.y - DECK_DEPTH, st.e1[1], st.e2[0], st.y - DECK_DEPTH, st.e2[1]);
      if (i < stations.length - 1) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        topIdx.push(a, c, b, b, c, d);
        botIdx.push(a, b, c, b, d, c);
      }
    }
    const mkStrip = (pos, idx, mat, name, walkable) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.name = name;
      if (walkable) { m.userData.walkable = true; m.userData.surfaceType = 'bridge'; walkableMeshes.push(m); }
      group.add(m);
      return m;
    };
    mkStrip(topPos, topIdx, mats.concrete, 'YangheMedianDeckTop', true);
    mkStrip(botPos, botIdx, mats.concreteDark, 'YangheMedianDeckBottom', false);
  }

  // ---------- 1.6) 四个苜蓿叶匝道：地面接路口，另一端爬升并入主线高架 ----------
  for (const rp of rampProfiles) {
    const { pts, halfW, len } = rp;
    buildTopRibbon(pts, halfW, 0, mats.asphalt, `YangheRampDeck_${rp.id}`, { walkable: true });
    buildTopRibbon(pts, halfW, -0.85, mats.concreteDark, `YangheRampBottom_${rp.id}`);
    buildSideStrips(pts, halfW, 0, -0.85, mats.concrete, `YangheRampSides_${rp.id}`);
    const skipAtS = (s) => {
      let lo = 0, hi = pts.length - 1;
      while (lo < hi - 1) { const mid = (lo + hi) >> 1; if (pts[mid].s <= s) lo = mid; else hi = mid; }
      return !rp.barrierOk[lo] || !rp.barrierOk[hi];
    };
    for (const side of [-1, 1]) {
      buildBarrier(pts, side * (halfW - BARRIER_W / 2), BARRIER_W, 0.95, mats.barrier, `YangheRampBarrier_${rp.id}_${side}`, skipAtS);
    }
    buildMarkings(pts, 0, 0.14, markWhite, { dash: true, period: 10, duty: 0.45 });
    buildMarkings(pts, -(halfW - 0.35), 0.14, markWhite);
    buildMarkings(pts, halfW - 0.35, 0.14, markWhite);
    let lastPier = 20;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      if (p.s - lastPier < 28) continue;
      const yBot = p.y - 0.85;
      const clear = yBot - p.ground;
      if (clear < 2.2) continue;
      if (roadClearance(p.x, p.z, 16) < 2.0) continue;
      lastPier = p.s;
      const h = clear + 0.4;
      addMesh(new THREE.CylinderGeometry(0.85, 0.95, h, 9), mats.concreteDark, p.x, p.ground + h / 2, p.z, { obstacle: true, name: `YangheRampPier_${rp.id}` });
      addMesh(new THREE.BoxGeometry(halfW * 2 + 0.8, 0.8, 1.6), mats.concrete, p.x, yBot - 0.4, p.z, { rotY: Math.atan2(p.tx, p.tz), obstacle: true, name: `YangheRampPierCap_${rp.id}` });
    }
  }

  // ---------- 2) 桥墩、承台与下穿门架墩 ----------
  const nearRamp = (x, z, r) => {
    for (const rp of rampProfiles) {
      for (const p of rp.pts) {
        if (Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && Math.hypot(p.x - x, p.z - z) < r) return true;
      }
    }
    return false;
  };
  for (let pi = 0; pi < profiles.length; pi++) {
    const { pts, sCross } = profiles[pi];
    let lastPierS = -999;
    for (const p of pts) {
      const yBot = p.y - DECK_DEPTH;
      const clear = yBot - p.ground;
      if (clear < 1.6) continue;
      if (Math.abs(p.s - sCross) < 17) continue;
      if (p.s - lastPierS < 26) continue;
      if (distToPolyline(p.x, p.z, GUTING_RD) < GUTING_HALF + 2.2) continue;
      if (nearRamp(p.x, p.z, 6.5)) continue;
      // 桥墩必须避开所有地面车行道，绝不立在下穿道路中间
      if (roadClearance(p.x, p.z, 18) < 1.8) continue;
      lastPierS = p.s;
      const h = clear + 0.4;
      const col = addMesh(new THREE.CylinderGeometry(1.05, 1.2, h, 10), mats.concreteDark, p.x, p.ground + h / 2, p.z, { obstacle: true, name: `YanghePier_${pi}` });
      col.scale.set(1.5, 1, 1.15);
      col.rotation.y = Math.atan2(p.tx, p.tz);
      // 盖梁
      const cap = addMesh(new THREE.BoxGeometry(DECK_W + 1.2, 1.0, 2.1), mats.concrete, p.x, yBot - 0.5, p.z, { obstacle: true, name: `YanghePierCap_${pi}` });
      cap.rotation.y = Math.atan2(p.tx, p.tz);
    }
    // 跨古亭/阳和大道门架墩：向两侧扫描净空位置，避免立柱落在任何车行道上
    let pC = pts[0];
    let best = 1e9;
    for (const p of pts) { const d = Math.abs(p.s - sCross); if (d < best) { best = d; pC = p; } }
    const yBotC = pC.y - DECK_DEPTH;
    const found = {};
    for (const side of [-1, 1]) {
      for (let lat = 9; lat <= 44; lat += 1.5) {
        const cx = pC.x + pC.nx * side * lat, cz = pC.z + pC.nz * side * lat;
        if (roadClearance(cx, cz, 20) > 2.2 && distToPolyline(cx, cz, GUTING_RD) > GUTING_HALF + 1.2) {
          found[side] = { lat, cx, cz };
          break;
        }
      }
    }
    if (found[-1] && found[1]) {
      for (const side of [-1, 1]) {
        const { cx, cz } = found[side];
        const gy = groundAt(cx, cz);
        const h = Math.max(2, yBotC - gy - 0.8);
        addMesh(new THREE.BoxGeometry(2.2, h, 2.2), mats.concreteDark, cx, gy + h / 2, cz, { rotY: Math.atan2(pC.tx, pC.tz), obstacle: true, name: 'YanghePortalColumn' });
      }
      const latL = found[-1].lat, latR = found[1].lat;
      const mx = pC.x + pC.nx * (latR - latL) * 0.5, mz = pC.z + pC.nz * (latR - latL) * 0.5;
      addMesh(new THREE.BoxGeometry(latL + latR + 2.4, 1.5, 2.6), mats.concrete, mx, yBotC - 0.75, mz, { rotY: Math.atan2(pC.tx, pC.tz), obstacle: true, name: 'YanghePortalBeam' });
    }
  }

  // ---------- 3) 苜蓿叶环道内侧绿地 + 花境 ----------
  for (const [gx, gz, gr] of LOOP_GREENS) {
    const gy = groundAt(gx, gz);
    // 缓坡草丘（两层圆柱）
    const mound = addMesh(new THREE.CylinderGeometry(gr, gr + 2.5, 0.55, 28), mats.grass, gx, gy + 0.28, gz, { name: 'YangheLoopLawn' });
    addMesh(new THREE.CylinderGeometry(gr * 0.58, gr * 0.62, 0.42, 24), mats.grassDark, gx, gy + 0.72, gz, { name: 'YangheLoopLawnUpper' });
    // 环形花境
    const flowerCols = [0xe85d75, 0xf2c14e, 0xf7f1e3, 0xb47ad9];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = gr * 0.78;
      const fm = new THREE.MeshStandardMaterial({ color: flowerCols[i % 4], roughness: 0.8 });
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 6), fm);
      fl.position.set(gx + Math.cos(a) * r, gy + 0.85, gz + Math.sin(a) * r);
      fl.scale.y = 0.6;
      group.add(fl);
    }
  }

  // ---------- 4) 匝道与立交区绿化（洋紫荆 + 灌木，实例化） ----------
  const treeMatricesTrunk = [], treeMatricesPink = [], treeMatricesPink2 = [], treeMatricesGreen = [], shrubMatrices = [];
  // 立交区道路线段（用于树木避让）
  const roadSegs = [];
  for (const ctrl of [...PATHS, GUTING_RD]) {
    for (let i = 0; i < ctrl.length - 1; i++) roadSegs.push([ctrl[i][0], ctrl[i][1], ctrl[i + 1][0], ctrl[i + 1][1], 6.5]);
  }
  // 匝道线也加入避让（粗略读取全局道路在此区域的路径）
  const extraRamps = [
    [[6643, 903], [6617, 940], [6581, 983], [6535, 1011], [6521, 1017], [6311, 1073], [6266, 1076], [6244, 1071], [6206, 1056], [6140, 1023]],
    [[6821, 1455], [6805, 1436], [6754, 1401], [6731, 1380], [6714, 1355], [6700, 1315], [6638, 1073], [6633, 1037], [6635, 1003], [6644, 967], [6662, 914]],
    [[6441, 1288], [6405, 1329], [6392, 1336], [6382, 1339], [6358, 1340], [6331, 1333], [6312, 1316], [6302, 1294], [6300, 1269], [6307, 1245], [6321, 1225], [6341, 1214], [6367, 1210], [6403, 1212]],
    [[6131, 1041], [6206, 1109], [6218, 1123], [6241, 1163], [6252, 1196], [6309, 1405], [6316, 1437], [6316, 1472], [6311, 1516], [6297, 1557]],
    [[6302, 1597], [6347, 1533], [6371, 1508], [6397, 1487], [6436, 1473], [6628, 1422], [6660, 1417], [6689, 1419], [6722, 1428], [6756, 1444], [6786, 1463], [6813, 1470]],
    [[6507, 1208], [6529, 1178], [6555, 1158], [6581, 1152], [6605, 1154], [6627, 1165], [6642, 1183], [6649, 1203], [6649, 1231], [6639, 1257], [6617, 1277], [6591, 1285], [6541, 1277]],
    [[6532, 1295], [6564, 1333], [6571, 1353], [6572, 1377], [6564, 1399], [6547, 1420], [6524, 1432], [6497, 1433], [6471, 1423], [6451, 1403], [6441, 1376], [6440, 1352], [6453, 1309]],
    [[6406, 1191], [6386, 1156], [6380, 1132], [6383, 1106], [6395, 1085], [6415, 1070], [6439, 1062], [6464, 1064], [6486, 1075], [6502, 1094], [6511, 1116], [6511, 1137], [6496, 1186]],
  ];
  for (const ctrl of extraRamps) for (let i = 0; i < ctrl.length - 1; i++) roadSegs.push([ctrl[i][0], ctrl[i][1], ctrl[i + 1][0], ctrl[i + 1][1], 4.6]);
  for (const ctrl of LOOP_RAMPS.map((r) => r.path)) for (let i = 0; i < ctrl.length - 1; i++) roadSegs.push([ctrl[i][0], ctrl[i][1], ctrl[i + 1][0], ctrl[i + 1][1], 5.2]);
  const nearAnyRoad = (x, z, extra = 3.5) => {
    for (const [ax, az, bx, bz, hw] of roadSegs) {
      if (segDist(x, z, ax, az, bx, bz) < hw + extra) return true;
    }
    if (roadClearance(x, z, Math.max(10, extra + 6)) < extra) return true;
    return false;
  };
  const inMainline = (x, z) => {
    const m = DECK_W / 2 + 4.5;
    for (const prof of profiles) {
      for (const p of prof.pts) {
        if (Math.hypot(p.x - x, p.z - z) < m) return true;
      }
    }
    for (const rp of rampProfiles) {
      for (const p of rp.pts) {
        if (Math.hypot(p.x - x, p.z - z) < rp.halfW + 4.5) return true;
      }
    }
    return false;
  };
  const addTreeInstance = (x, y, z, scale, pink) => {
    dummy.position.set(x, y + 1.9 * scale, z);
    dummy.quaternion.identity();
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    treeMatricesTrunk.push(dummy.matrix.clone());
    const blobs = [[0, 4.3, 0, 2.1], [-1.2, 3.9, 0.5, 1.6], [1.2, 4.0, -0.5, 1.55]];
    blobs.forEach(([bx, by, bz, br], i) => {
      dummy.position.set(x + bx * scale, y + by * scale, z + bz * scale);
      dummy.quaternion.identity();
      dummy.scale.set(br * scale, br * scale * 0.85, br * scale);
      dummy.updateMatrix();
      const arr = pink ? (i % 2 ? treeMatricesPink2 : treeMatricesPink) : treeMatricesGreen;
      arr.push(dummy.matrix.clone());
    });
  };
  // 环道绿地内种树
  let seed = 31;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const [gx, gz, gr] of LOOP_GREENS) {
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (gr - 8);
      const x = gx + Math.cos(a) * r, z = gz + Math.sin(a) * r;
      if (nearAnyRoad(x, z, 4) || inMainline(x, z) || roadClearance(x, z, 16) < 4.5) continue;
      addTreeInstance(x, groundAt(x, z) + 0.5, z, 0.9 + rnd() * 0.45, rnd() < 0.72);
    }
  }
  // 立交外围道路绿化带
  for (let i = 0; i < 150; i++) {
    const x = 6080 + rnd() * 860, z = 860 + rnd() * 780;
    if (nearAnyRoad(x, z, 6.5) || inMainline(x, z) || roadClearance(x, z, 18) < 7.0) continue;
    if (distToPolyline(x, z, GUTING_RD) < GUTING_HALF + 5) continue;
    // 避免过密
    let tooClose = false;
    for (let k = Math.max(0, treeMatricesTrunk.length - 30); k < treeMatricesTrunk.length; k++) {
      const m = treeMatricesTrunk[k].elements;
      if (Math.hypot(m[12] - x, m[14] - z) < 9) { tooClose = true; break; }
    }
    if (tooClose) continue;
    addTreeInstance(x, groundAt(x, z), z, 0.85 + rnd() * 0.5, rnd() < 0.7);
  }
  // 灌木丛
  for (let i = 0; i < 260; i++) {
    const x = 6120 + rnd() * 780, z = 900 + rnd() * 700;
    if (nearAnyRoad(x, z, 2.2) || inMainline(x, z) || roadClearance(x, z, 14) < 3.2) continue;
    if (distToPolyline(x, z, GUTING_RD) < GUTING_HALF + 2) continue;
    dummy.position.set(x, groundAt(x, z) + 0.5, z);
    dummy.quaternion.identity();
    const sc = 0.65 + rnd() * 0.6;
    dummy.scale.set(sc * 1.25, sc * 0.7, sc * 1.25);
    dummy.updateMatrix();
    shrubMatrices.push(dummy.matrix.clone());
  }
  const addInstanced = (geo, mat, matrices, name) => {
    if (!matrices.length) return null;
    const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
    for (let i = 0; i < matrices.length; i++) inst.setMatrixAt(i, matrices[i]);
    inst.name = name; inst.frustumCulled = false;
    group.add(inst);
    return inst;
  };
  addInstanced(new THREE.CylinderGeometry(0.26, 0.4, 3.8, 7), mats.trunk, treeMatricesTrunk, 'YangheTreesTrunks');
  addInstanced(new THREE.SphereGeometry(1, 8, 7), mats.bauhinia, treeMatricesPink, 'YangheBauhiniaA');
  addInstanced(new THREE.SphereGeometry(1, 8, 7), mats.bauhiniaLight, treeMatricesPink2, 'YangheBauhiniaB');
  addInstanced(new THREE.SphereGeometry(1, 8, 7), mats.leaf, treeMatricesGreen, 'YangheGreenTrees');
  addInstanced(new THREE.SphereGeometry(1, 7, 6), mats.shrub, shrubMatrices, 'YangheShrubs');

  // ---------- 5) 路灯（主线高架 + 匝道环道） ----------
  const poleM = [], armM = [], headM = [];
  for (let pi = 0; pi < profiles.length; pi++) {
    const { pts } = profiles[pi];
    let acc = 12;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      if (p.s < acc) continue;
      acc += 32;
      for (const side of [-1, 1]) {
        const lat = side * (DECK_W / 2 - 0.18);
        const x = p.x + p.nx * lat, z = p.z + p.nz * lat;
        const y = p.y + BARRIER_H;
        dummy.position.set(x, y + 4.4, z);
        dummy.quaternion.identity();
        dummy.scale.set(0.2, 8.8, 0.2);
        dummy.updateMatrix();
        poleM.push(dummy.matrix.clone());
        // 灯臂伸向车道
        const ax = x - p.nx * side * 2.2, az = z - p.nz * side * 2.2;
        const dx = ax - x, dz = az - z, len = Math.hypot(dx, dz);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(dx / len, 0, dz / len));
        dummy.position.set((x + ax) / 2, y + 8.7, (z + az) / 2);
        dummy.quaternion.copy(q);
        dummy.scale.set(len, 0.16, 0.16);
        dummy.updateMatrix();
        armM.push(dummy.matrix.clone());
        dummy.position.set(ax, y + 8.45, az);
        dummy.quaternion.identity();
        dummy.scale.set(0.46, 0.24, 0.72);
        dummy.updateMatrix();
        headM.push(dummy.matrix.clone());
      }
    }
  }
  // 环道外圈景观灯（每环 4 盏）
  for (const [gx, gz, gr] of LOOP_GREENS) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const x = gx + Math.cos(a) * (gr + 5), z = gz + Math.sin(a) * (gr + 5);
      if (nearAnyRoad(x, z, 3)) continue;
      const gy = groundAt(x, z);
      dummy.position.set(x, gy + 3.6, z);
      dummy.quaternion.identity();
      dummy.scale.set(0.16, 7.2, 0.16);
      dummy.updateMatrix();
      poleM.push(dummy.matrix.clone());
      dummy.position.set(x, gy + 7.35, z);
      dummy.quaternion.identity();
      dummy.scale.set(0.44, 0.44, 0.44);
      dummy.updateMatrix();
      headM.push(dummy.matrix.clone());
    }
  }
  addInstanced(new THREE.CylinderGeometry(0.5, 0.6, 1, 8), mats.steel, poleM, 'YangheLampPoles');
  addInstanced(new THREE.BoxGeometry(1, 1, 1), mats.steel, armM, 'YangheLampArms');
  addInstanced(new THREE.SphereGeometry(0.5, 8, 6), glowLamp, headM, 'YangheLampHeads');

  // ---------- 6) 龙门指示牌与桥名标识 ----------
  const gantryMat1 = makeSignMat(['阳和立交', '古亭大道  /  阳和大道'], { w: 1024, h: 440, bg: '#16613a', fg: '#ffffff', accent: '#f2e6b8', border: 14, sub: 'YANGHE INTERCHANGE' });
  const gantryMat2 = makeSignMat(['静兰大桥  /  泉南高速', '柳州城区  ·  阳和工业新区'], { w: 1024, h: 440, bg: '#16613a', fg: '#ffffff', accent: '#f2e6b8', border: 14, sub: 'JINGLAN BRIDGE / QUANNAN EXPWY' });
  const addGantry = (prof, sPos, mat, flip) => {
    const { pts } = prof;
    let p = pts[0];
    let best = 1e9;
    for (const q of pts) { const d = Math.abs(q.s - sPos); if (d < best) { best = d; p = q; } }
    const topY = p.y + 6.6;
    // 两侧立柱直接落在桥面护栏内侧，不落地占道
    const baseY = p.y - 0.2;
    for (const side of [-1, 1]) {
      const lat = side * (DECK_W / 2 - 0.25);
      const x = p.x + p.nx * lat, z = p.z + p.nz * lat;
      const h = topY - baseY + 0.4;
      addMesh(new THREE.BoxGeometry(0.42, h, 0.42), mats.steel, x, baseY + h / 2, z, { rotY: Math.atan2(p.tx, p.tz), obstacle: true, name: 'YangheGantryPost' });
    }
    // 横梁
    const beam = addMesh(new THREE.BoxGeometry(DECK_W + 3.2, 0.42, 0.42), mats.steel, p.x, topY, p.z, { rotY: Math.atan2(p.tx, p.tz), name: 'YangheGantryBeam' });
    // 指示牌面（朝向来车方向）
    const yaw = Math.atan2(p.tx, p.tz) + (flip ? Math.PI : 0);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.6), mat);
    board.position.set(p.x, topY - 1.55, p.z);
    board.rotation.y = yaw;
    group.add(board);
    const back = new THREE.Mesh(new THREE.BoxGeometry(9.9, 2.85, 0.16), mats.steel);
    back.position.set(p.x - (flip ? -p.tx : p.tx) * 0.09, topY - 1.55, p.z - (flip ? -p.tz : p.tz) * 0.09);
    back.rotation.y = yaw;
    group.add(back);
    // 小型车道指示（绿底白箭头）
    const laneMat = makeSignMat(['↑ 阳和  ↑ 柳州'], { w: 768, h: 160, bg: '#16613a', fg: '#ffffff', accent: '#f2e6b8', border: 8 });
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.05), laneMat);
    lane.position.set(p.x, topY - 3.25, p.z);
    lane.rotation.y = yaw;
    group.add(lane);
  };
  addGantry(profiles[0], 78, gantryMat1, true);
  addGantry(profiles[1], 96, gantryMat2, true);

  // 立交桥名侧牌（面向古亭大道下穿方向）
  const sideSignMat = makeSignMat(['阳和立交'], { w: 1024, h: 300, bg: '#1f4f7a', fg: '#ffffff', accent: '#f2d58a', border: 12, sub: 'YANGHE INTERCHANGE' });
  for (let pi = 0; pi < profiles.length; pi++) {
    const { sCross } = profiles[pi];
    const other = profiles[1 - pi];
    const p = sampleAtS(profiles[pi], sCross);
    let bestD = 1e9, bestQ = null;
    for (const q of other.pts) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bestD) { bestD = d; bestQ = q; } }
    const vx = bestQ ? bestQ.x - p.x : 0, vz = bestQ ? bestQ.z - p.z : 0;
    const otherSide = vx * p.nx + vz * p.nz >= 0 ? 1 : -1;
    const side = -otherSide; // 仅外侧悬挂桥名牌
    const lat = side * (DECK_W / 2 + 0.3);
    const x = p.x + p.nx * lat, z = p.z + p.nz * lat;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.85), sideSignMat);
    board.position.set(x, p.y - 1.0, z);
    board.rotation.y = Math.atan2(p.tx, p.tz) + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
    group.add(board);
  }

  // 匝道导向牌与黄黑导向标
  const rampSignMat = makeSignMat(['出口 EXIT', '阳和大道 / 古亭大道'], { w: 768, h: 300, bg: '#16613a', fg: '#ffffff', accent: '#f2e6b8', border: 10 });
  const rampSigns = [
    [6680, 940, 0.3], [6800, 1430, -0.5], [6160, 1060, 1.2], [6320, 1500, -1.3],
  ];
  for (const [sx, sz, ry] of rampSigns) {
    if (roadClearance(sx, sz, 14) < 3.0 || inMainline(sx, sz)) continue;
    const gy = groundAt(sx, sz);
    addMesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), mats.steel, sx, gy + 1.8, sz, { obstacle: true, name: 'YangheRampSignPost' });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.35), rampSignMat);
    board.position.set(sx, gy + 3.2, sz);
    board.rotation.y = ry;
    group.add(board);
  }
  const chevMat = makeChevronMat();
  for (const [gx, gz, gr] of LOOP_GREENS) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.9;
      const x = gx + Math.cos(a) * (gr + 1.8), z = gz + Math.sin(a) * (gr + 1.8);
      if (nearAnyRoad(x, z, 0.5)) continue;
      const gy = groundAt(x, z);
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.05), chevMat);
      board.position.set(x, gy + 1.15, z);
      board.rotation.y = -a + Math.PI / 2;
      group.add(board);
      addMesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), mats.steel, x, gy + 0.5, z, { obstacle: true });
    }
  }

  group.userData.walkableMeshes = walkableMeshes;
  group.userData.extraObstacleMeshes = extraObstacleMeshes;
  return group;
}
