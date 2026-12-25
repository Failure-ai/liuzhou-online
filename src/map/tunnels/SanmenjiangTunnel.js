import * as THREE from 'three';

/**
 * 三门江隧道（曙光大道双洞山体隧道）与柳南高速下穿通道。
 * - 3D：隧道洞身、路面、边线、洞门、洞门铭牌与照明带（静态合批、0 动态光源）；
 * - 物理：sampleTunnelSurface() 为 WorldCollision 提供洞内可行走/行车表面覆盖，
 *   使玩家可在山体隧道/下穿通道内正常通行，而不影响山顶地形。
 */
const TUNNELS = Object.freeze([
  {
    id: 'sanmenjiang-east',
    width: 8.6,
    height: 5.8,
    // 东洞：入口 A → OSM 630959673 隧道段 → 出口 B（与曙光大道地面段衔接）
    path: [
      [10408.96, -3568.78], [10395, -3552], [9527, -3016], [9433, -2978], [9313, -2945], [9234, -2934], [9226.65, -2933.75],
    ],
    yStart: 39.25,
    yEnd: 35.17,
  },
  {
    id: 'sanmenjiang-west',
    width: 8.6,
    height: 5.8,
    // 西洞：OSM 630959672 隧道段（两端分别衔接曙光大道地面段）
    path: [[10377, -3602], [9462, -3036], [9321, -2984], [9233, -2970]],
    yStart: 45.7,
    yEnd: 39.42,
  },
  {
    id: 'liunan-underpass',
    width: 6.8,
    height: 4.0,
    path: [[9761, 2199], [9826, 2216]],
    yStart: 36.77,
    yEnd: 32.07,
    dip: 5.2,
  },
]);

const PORTALS = Object.freeze([
  { x: 10408.96, z: -3568.78, y: 39.25, label: '三门江隧道', sub: '入口 ENTRANCE', width: 11.6, height: 7.6, tube: 'sanmenjiang-east' },
  { x: 9226.65, z: -2933.75, y: 35.17, label: '三门江隧道', sub: '出口 EXIT', width: 11.6, height: 7.6, tube: 'sanmenjiang-east' },
  { x: 10377, z: -3602, y: 45.7, label: '三门江隧道', sub: '入口 ENTRANCE', width: 11.6, height: 7.6, tube: 'sanmenjiang-west' },
  { x: 9233, z: -2970, y: 39.42, label: '三门江隧道', sub: '出口 EXIT', width: 11.6, height: 7.6, tube: 'sanmenjiang-west' },
  { x: 9761, z: 2199, y: 36.77, label: '柳南高速下穿', sub: '下穿通道', width: 8.8, height: 5.4, tube: 'liunan-underpass' },
  { x: 9826, z: 2216, y: 32.07, label: '柳南高速下穿', sub: '下穿通道', width: 8.8, height: 5.4, tube: 'liunan-underpass' },
]);

function polylineLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return len;
}

function sampleTube(tube, x, z, refY) {
  const path = tube.path;
  let bestD = Infinity, bestY = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const l2 = dx * dx + dz * dz;
    let t = l2 > 1e-9 ? ((x - a[0]) * dx + (z - a[1]) * dz) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - (a[0] + t * dx), z - (a[1] + t * dz));
    if (d >= bestD) continue;
    bestD = d;
    const total = polylineLength(path);
    const before = polylineLength(path.slice(0, i + 1));
    const frac = Math.max(0, Math.min(1, (before + Math.hypot(dx, dz) * t) / Math.max(1, total)));
    let y = tube.yStart + (tube.yEnd - tube.yStart) * frac;
    if (tube.dip) y -= tube.dip * Math.sin(Math.PI * frac);
    bestY = y;
  }
  if (bestD > tube.width * 0.5 - 0.15) return null;
  if (Number.isFinite(refY) && Math.abs(refY - bestY) > (tube.dip ? 5.0 : 7.5)) return null;
  return bestY;
}

export function sampleTunnelSurface(x, z, mapCtx, refY) {
  let best = null;
  for (const tube of TUNNELS) {
    const y = sampleTube(tube, x, z, refY);
    if (y === null) continue;
    if (!best || Math.abs((refY ?? y) - y) < Math.abs((refY ?? best.y) - best.y)) best = { y, tube };
  }
  if (!best) return null;
  return {
    y: best.y + 0.08,
    terrainY: mapCtx?.sampleHeight ? mapCtx.sampleHeight(x, z) : best.y,
    ceilingY: best.y + best.tube.height - 0.35,
    surfaceType: 'tunnel',
    hitMeshName: `TunnelFloor_${best.tube.id}`,
    inWaterBlocked: false,
    forceOverride: true,
    isTunnel: true,
    isCoveredTunnel: true,
  };
}

function makeSignTexture(label, sub) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f5132';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 50px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.fillText(label, 256, 52);
  ctx.font = '700 26px "Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.fillStyle = '#ccf73a';
  ctx.fillText(sub, 256, 98);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildTube(tube) {
  const path = tube.path;
  const stations = [];
  const total = polylineLength(path);
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.ceil(segLen / 14));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      const before = polylineLength(path.slice(0, i + 1));
      const frac = Math.max(0, Math.min(1, (before + segLen * t) / Math.max(1, total)));
      let y = tube.yStart + (tube.yEnd - tube.yStart) * frac;
      if (tube.dip) y -= tube.dip * Math.sin(Math.PI * frac);
      stations.push({ x, z, y, dx: b[0] - a[0], dz: b[1] - a[1] });
    }
  }
  const last = path[path.length - 1];
  stations.push({ x: last[0], z: last[1], y: tube.yEnd, dx: last[0] - path[path.length - 2][0], dz: last[1] - path[path.length - 2][1] });

  const posFloor = [], posLane = [], posEdge = [], posWall = [], posLight = [];
  const hw = tube.width * 0.5;
  const wallH = 2.15;
  const archH = tube.height - wallH;
  const ARCH_SEG = 8;
  // 先为所有断面计算切向/法向，避免下一断面法向尚未赋值导致 NaN 顶点
  for (const st of stations) {
    const len = Math.hypot(st.dx, st.dz) || 1;
    st.tx = st.dx / len; st.tz = st.dz / len;
    st.nx = -st.tz; st.nz = st.tx;
  }
  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    if (i === stations.length - 1) continue;
    const n = stations[i + 1];
    const quad = (arr, a, b, c, d) => { arr.push(...a, ...b, ...c, ...a, ...c, ...d); };
    const L = (p, off, yOff) => [p.x + p.nx * off, p.y + yOff, p.z + p.nz * off];
    // 路面
    quad(posFloor, L(st, -hw, 0), L(st, hw, 0), L(n, hw, 0), L(n, -hw, 0));
    // 车道中线（虚线）
    if (i % 2 === 0) {
      const dashLen = Math.min(0.55, 0.55);
      const mid = (p, f) => [p.x + (n.x - p.x) * f, p.y, p.z + (n.z - p.z) * f];
      const a = mid(st, 0.15), b = mid(st, 0.15 + dashLen * 0.7);
      const a0 = [a[0] - st.nx * 0.09, a[1] + 0.02, a[2] - st.nz * 0.09], a1 = [a[0] + st.nx * 0.09, a[1] + 0.02, a[2] + st.nz * 0.09];
      const b0 = [b[0] - st.nx * 0.09, b[1] + 0.02, b[2] - st.nz * 0.09], b1 = [b[0] + st.nx * 0.09, b[1] + 0.02, b[2] + st.nz * 0.09];
      quad(posLane, a0, a1, b1, b0);
    }
    // 两侧边线
    for (const side of [-1, 1]) {
      const off = side * (hw - 0.35);
      quad(posEdge, L(st, off - 0.08, 0.02), L(st, off + 0.08, 0.02), L(n, off + 0.08, 0.02), L(n, off - 0.08, 0.02));
    }
    // 洞壁与拱顶
    for (let s = 0; s < ARCH_SEG; s++) {
      const a0 = (s / ARCH_SEG) * Math.PI, a1 = ((s + 1) / ARCH_SEG) * Math.PI;
      const p0x = Math.cos(a0) * hw, p0y = wallH + Math.sin(a0) * archH;
      const p1x = Math.cos(a1) * hw, p1y = wallH + Math.sin(a1) * archH;
      const a = L(st, p0x, p0y), b = L(st, p1x, p1y), c = L(n, p1x, p1y), d = L(n, p0x, p0y);
      quad(posWall, a, b, c, d);
    }
    // 两侧直墙
    for (const side of [-1, 1]) {
      const off = side * hw;
      quad(posWall, L(st, off, 0), L(st, off, wallH), L(n, off, wallH), L(n, off, 0));
    }
    // 顶部照明带
    if (i % 2 === 1) {
      const cx = st.x, cz = st.z, cy = st.y + tube.height - 0.28;
      const w = 0.42, l = 0.9;
      const a = [cx - st.nx * w - st.tx * l, cy, cz - st.nz * w - st.tz * l];
      const b = [cx + st.nx * w - st.tx * l, cy, cz + st.nz * w - st.tz * l];
      const c = [cx + st.nx * w + st.tx * l, cy, cz + st.nz * w + st.tz * l];
      const d = [cx - st.nx * w + st.tx * l, cy, cz - st.nz * w + st.tz * l];
      quad(posLight, a, b, c, d);
    }
  }
  const group = new THREE.Group();
  group.name = `TunnelTube_${tube.id}`;
  const addMesh = (positions, material, name, doubleSide = false) => {
    if (!positions.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    if (doubleSide) material.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.receiveShadow = false;
    mesh.castShadow = false;
    mesh.userData.walkable = false;
    group.add(mesh);
    return mesh;
  };
  addMesh(posFloor, new THREE.MeshStandardMaterial({ color: 0x24272d, roughness: 0.92, metalness: 0.05 }), `TunnelFloor_${tube.id}`);
  addMesh(posLane, new THREE.MeshBasicMaterial({ color: 0xf3f4f6 }), `TunnelLane_${tube.id}`);
  addMesh(posEdge, new THREE.MeshBasicMaterial({ color: 0xd7dde5 }), `TunnelEdge_${tube.id}`);
  addMesh(posWall, new THREE.MeshStandardMaterial({ color: 0x9aa1a8, roughness: 0.95, metalness: 0.0 }), `TunnelWall_${tube.id}`, true);
  addMesh(posLight, new THREE.MeshBasicMaterial({ color: 0xfff2c4 }), `TunnelLights_${tube.id}`, true);
  return group;
}

function buildPortal(def) {
  const g = new THREE.Group();
  g.name = `TunnelPortal_${def.label}_${Math.round(def.x)}`;
  const w = def.width, h = def.height;
  const concrete = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.9 });
  const concreteDark = new THREE.MeshStandardMaterial({ color: 0x7b8087, roughness: 0.92 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x090b0e });
  const box = (bw, bh, bd, x, y, z, mat, name) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    mesh.position.set(x, y, z);
    mesh.name = name;
    mesh.userData.obstacle = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    g.add(mesh);
    return mesh;
  };
  const openingW = w - 2.6;
  const openingH = h - 1.9;
  const pillarW = (w - openingW) / 2;
  box(pillarW, h, 1.6, -(openingW / 2 + pillarW / 2), h / 2, 0, concrete, 'PortalPillarL');
  box(pillarW, h, 1.6, openingW / 2 + pillarW / 2, h / 2, 0, concrete, 'PortalPillarR');
  box(w, h - openingH, 1.9, 0, openingH + (h - openingH) / 2, 0, concrete, 'PortalLintel');
  // 洞门内暗面（遮挡远处山体）
  const cap = new THREE.Mesh(new THREE.PlaneGeometry(openingW, openingH), dark);
  cap.position.set(0, openingH / 2, -0.72);
  cap.name = 'PortalMouth';
  g.add(cap);
  // 翼墙
  box(1.4, h * 0.78, 4.6, -(w / 2 + 0.7), h * 0.39, -1.0, concreteDark, 'PortalWingL');
  box(1.4, h * 0.78, 4.6, w / 2 + 0.7, h * 0.39, -1.0, concreteDark, 'PortalWingR');
  // 洞门铭牌
  const signMat = new THREE.MeshBasicMaterial({ map: makeSignTexture(def.label, def.sub) });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(6.4, w - 1.2), 1.55), signMat);
  sign.position.set(0, openingH + (h - openingH) * 0.52, 1.02);
  sign.name = 'PortalSign';
  g.add(sign);
  // 顶部警示灯（静态发光球）
  const amber = new THREE.MeshBasicMaterial({ color: 0xffb020 });
  for (const sx of [-1, 1]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), amber);
    lamp.position.set(sx * (w / 2 - 0.7), h + 0.15, 0.6);
    g.add(lamp);
  }
  return g;
}

export function createTunnelStructures({ mapCtx } = {}) {
  const group = new THREE.Group();
  group.name = 'SanmenjiangTunnelLayer';
  for (const tube of TUNNELS) group.add(buildTube(tube));
  const extraObstacleMeshes = [];
  for (const p of PORTALS) {
    const portal = buildPortal(p);
    const tube = TUNNELS.find((t) => t.id === p.tube);
    const ref = p.tube === 'liunan-underpass' ? null : tube;
    let yaw = 0;
    if (ref) {
      const pts = ref.path;
      // 洞门朝外：入口朝东、出口朝西（按最近端点切线）
      let bestI = 0, bestD = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const d = Math.hypot(pts[i][0] - p.x, pts[i][1] - p.z);
        if (d < bestD) { bestD = d; bestI = i; }
      }
      const nxt = pts[Math.min(pts.length - 1, bestI + 1)];
      const prv = pts[Math.max(0, bestI - 1)];
      let dx = nxt[0] - prv[0], dz = nxt[1] - prv[1];
      const atStart = bestI === 0;
      if (atStart) { dx = -dx; dz = -dz; }
      yaw = Math.atan2(dx, dz);
    } else {
      yaw = p.x < 9790 ? Math.atan2(-0.92, -0.39) : Math.atan2(0.92, 0.39);
    }
    const groundY = mapCtx?.sampleHeight ? mapCtx.sampleHeight(p.x, p.z) : p.y;
    portal.position.set(p.x, Math.min(p.y, groundY - 0.08), p.z);
    portal.rotation.y = yaw;
    portal.traverse((o) => { if (o.isMesh && o.userData.obstacle === true) extraObstacleMeshes.push(o); });
    group.add(portal);
  }
  group.userData.extraObstacleMeshes = extraObstacleMeshes;
  return group;
}
