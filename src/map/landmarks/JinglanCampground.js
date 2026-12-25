import * as THREE from 'three';

/**
 * 静兰梦田湾露营地（小型游乐园）：入口木牌坊、帐篷营位、篝火、旋转木马、滑梯、秋千、
 * 木屋售票亭与串灯花境。位于静兰滨江 (5393.35, 399.02)，静态低面模型，0 动态光源。
 */
export function createJinglanCampground({ mapCtx } = {}) {
  const group = new THREE.Group();
  group.name = 'JinglanCampground';
  const CX = 5393.35, CZ = 399.02;
  const groundY = mapCtx?.sampleHeight ? mapCtx.sampleHeight(CX, CZ) : -2.2;
  group.position.set(CX, groundY, CZ);

  const extraObstacleMeshes = [];
  const mats = {
    wood: new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.85 }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x6f4a2a, roughness: 0.9 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xf4e7c5, roughness: 0.85 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xf08a3c, roughness: 0.8 }),
    teal: new THREE.MeshStandardMaterial({ color: 0x2fa7a0, roughness: 0.8 }),
    red: new THREE.MeshStandardMaterial({ color: 0xd9534f, roughness: 0.8 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.8 }),
    green: new THREE.MeshStandardMaterial({ color: 0x4f8a4b, roughness: 0.9 }),
    grass: new THREE.MeshStandardMaterial({ color: 0x5fa35a, roughness: 0.95 }),
    stone: new THREE.MeshStandardMaterial({ color: 0xb7b2a6, roughness: 0.95 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.9 }),
    white: new THREE.MeshStandardMaterial({ color: 0xfafaf7, roughness: 0.85 }),
  };
  const glow = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8 });

  const addBox = (w, h, d, x, y, z, mat, rotY = 0, obstacle = false, name = '') => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    m.rotation.y = rotY;
    m.castShadow = false;
    m.receiveShadow = false;
    if (name) m.name = name;
    if (obstacle) { m.userData.obstacle = true; extraObstacleMeshes.push(m); }
    group.add(m);
    return m;
  };
  const addCyl = (rTop, rBot, h, x, y, z, mat, segs = 12, obstacle = false, name = '') => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), mat);
    m.position.set(x, y + h / 2, z);
    if (name) m.name = name;
    if (obstacle) { m.userData.obstacle = true; extraObstacleMeshes.push(m); }
    group.add(m);
    return m;
  };
  const addCone = (r, h, x, y, z, mat, segs = 8) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, segs), mat);
    m.position.set(x, y + h / 2, z);
    group.add(m);
    return m;
  };

  // 草地与圆形木平台
  addCyl(26, 26, 0.12, 0, 0.01, 0, mats.grass, 28, false, 'CampGroundLawn');
  addCyl(8.5, 8.5, 0.18, 0, 0.1, 0, mats.wood, 24, false, 'CampDeck');

  // 入口木牌坊（朝向来路东北侧）
  const entrance = new THREE.Group();
  entrance.position.set(21, 0, 15);
  entrance.rotation.y = Math.atan2(26, 15);
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024; signCanvas.height = 256;
  const sctx = signCanvas.getContext('2d');
  sctx.fillStyle = '#5a3418';
  sctx.fillRect(0, 0, 1024, 256);
  sctx.strokeStyle = '#f2d49b';
  sctx.lineWidth = 14;
  sctx.strokeRect(12, 12, 1000, 232);
  sctx.fillStyle = '#fff6dc';
  sctx.textAlign = 'center';
  sctx.textBaseline = 'middle';
  sctx.font = '900 108px "Microsoft YaHei", "PingFang SC", sans-serif';
  sctx.fillText('静兰梦田湾露营地', 512, 106);
  sctx.font = '700 44px "Microsoft YaHei", "PingFang SC", sans-serif';
  sctx.fillStyle = '#ffd98a';
  sctx.fillText('JINGLAN DREAM FIELD CAMPGROUND', 512, 202);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const pillarGeo = new THREE.BoxGeometry(0.55, 4.6, 0.55);
  for (const sx of [-4.6, 4.6]) {
    const p = new THREE.Mesh(pillarGeo, mats.woodDark);
    p.position.set(sx, 2.3, 0);
    p.userData.obstacle = true;
    extraObstacleMeshes.push(p);
    entrance.add(p);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.5, 0.7), mats.woodDark);
  beam.position.set(0, 4.55, 0);
  entrance.add(beam);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 2.3), signMat);
  sign.position.set(0, 3.55, 0.37);
  entrance.add(sign);
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(9.4, 2.5, 0.18), mats.wood);
  signBack.position.set(0, 3.55, 0.24);
  entrance.add(signBack);
  group.add(entrance);

  // 帐篷营位
  const tentColors = [mats.orange, mats.teal, mats.cream, mats.red, mats.yellow, mats.orange];
  const tentPos = [[-15, -10], [-5, -17], [8, -15], [16, -5], [14, 8], [-11, 11]];
  tentPos.forEach(([tx, tz], i) => {
    const tent = new THREE.Group();
    tent.position.set(tx, 0.14, tz);
    tent.rotation.y = i * 0.7;
    const body = new THREE.Mesh(new THREE.ConeGeometry(3.1, 3.4, 4), tentColors[i % tentColors.length]);
    body.rotation.y = Math.PI / 4;
    body.position.y = 1.7;
    body.castShadow = false;
    tent.add(body);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), mats.dark);
    door.position.set(0, 0.8, 2.05);
    tent.add(door);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), mats.white);
    pole.position.set(0, 3.6, 0);
    tent.add(pole);
    group.add(tent);
  });

  // 中央篝火
  addCyl(1.25, 1.35, 0.28, 0, 0.18, 0, mats.stone, 14, false, 'CampFireRing');
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.5, 6), mats.woodDark);
    log.position.set(Math.cos(a) * 0.55, 0.44, Math.sin(a) * 0.55);
    log.rotation.z = Math.PI / 2.6;
    log.rotation.y = a;
    group.add(log);
  }
  addCone(0.55, 1.25, 0, 0.45, 0, flameMat, 7);
  addCone(0.32, 0.85, 0.05, 0.62, 0.04, glow, 7);

  // 小型游乐园：旋转木马
  const carousel = new THREE.Group();
  carousel.position.set(-2, 0.16, 15);
  const cBase = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.3, 0.35, 18), mats.stone);
  cBase.position.y = 0.18; cBase.userData.obstacle = true; extraObstacleMeshes.push(cBase); carousel.add(cBase);
  const cRoof = new THREE.Mesh(new THREE.ConeGeometry(4.5, 1.9, 12), mats.red);
  cRoof.position.y = 4.4; carousel.add(cRoof);
  const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.8, 8), mats.yellow);
  cPole.position.y = 2.3; carousel.add(cPole);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * 2.6, pz = Math.sin(a) * 2.6;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6), mats.white);
    rod.position.set(px, 2.1, pz); carousel.add(rod);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.5), i % 2 ? mats.cream : mats.orange);
    seat.position.set(px, 1.35, pz); seat.rotation.y = -a; carousel.add(seat);
  }
  group.add(carousel);

  // 滑梯
  const slide = new THREE.Group();
  slide.position.set(13, 0.12, 13);
  slide.rotation.y = -0.7;
  const slideTower = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.6, 1.7), mats.teal);
  slideTower.position.set(0, 1.3, 0); slideTower.userData.obstacle = true; extraObstacleMeshes.push(slideTower); slide.add(slideTower);
  const slideRoof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.1, 4), mats.red);
  slideRoof.position.set(0, 3.15, 0); slideRoof.rotation.y = Math.PI / 4; slide.add(slideRoof);
  const chute = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.16, 4.4), mats.yellow);
  chute.position.set(0, 0.9, 3.0); chute.rotation.x = 0.42; slide.add(chute);
  group.add(slide);

  // 秋千
  const swing = new THREE.Group();
  swing.position.set(-15, 0.12, -2);
  swing.rotation.y = 0.5;
  for (const sx of [-1.8, 1.8]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.0, 0.16), mats.woodDark);
    leg.position.set(sx, 1.5, 0); leg.rotation.z = sx > 0 ? -0.16 : 0.16; swing.add(leg);
  }
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.8, 6), mats.woodDark);
  topBar.rotation.z = Math.PI / 2; topBar.position.y = 2.95; swing.add(topBar);
  for (const sx of [-0.8, 0.8]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.42), mats.orange);
    seat.position.set(sx, 1.0, 0); swing.add(seat);
    for (const dx of [-0.35, 0.35]) {
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.0, 4), mats.white);
      rope.position.set(sx + dx, 2.0, 0); swing.add(rope);
    }
  }
  group.add(swing);

  // 售票小木屋
  const booth = new THREE.Group();
  booth.position.set(17, 0.12, -10);
  booth.rotation.y = -0.5;
  const bBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.7, 3.0), mats.wood);
  bBody.position.y = 1.35; bBody.userData.obstacle = true; extraObstacleMeshes.push(bBody); booth.add(bBody);
  const bRoof = new THREE.Mesh(new THREE.ConeGeometry(3.0, 1.6, 4), mats.red);
  bRoof.position.y = 3.5; bRoof.rotation.y = Math.PI / 4; booth.add(bRoof);
  const bWin = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.0), glow);
  bWin.position.set(0, 1.7, 1.52); booth.add(bWin);
  group.add(booth);

  // 木栈道/野餐桌
  for (const [px, pz, rot] of [[-11, 5, 0.4], [6, 13, -0.3], [13, -12, 0.8]]) {
    const table = new THREE.Group();
    table.position.set(px, 0.12, pz); table.rotation.y = rot;
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.1), mats.wood);
    top.position.y = 0.85; table.add(top);
    for (const bx of [-0.9, 0.9]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 1.5), mats.woodDark);
      bench.position.set(bx * 1.55, 0.5, 0); table.add(bench);
    }
    group.add(table);
  }

  // 串灯与围栏
  const polePos = [[-22, 6], [-14, -20], [4, -24], [22, -6], [22, 10], [-6, 22], [-18, 16]];
  polePos.forEach(([x, z], i) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6), mats.woodDark);
    pole.position.set(x, 2.1, z);
    group.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), bulbMat);
    bulb.position.set(x, 4.15, z);
    group.add(bulb);
    const next = polePos[(i + 1) % polePos.length];
    const dist = Math.hypot(next[0] - x, next[1] - z);
    if (dist < 30) {
      for (let k = 1; k < 5; k++) {
        const f = k / 5;
        const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 4), bulbMat);
        b2.position.set(x + (next[0] - x) * f, 4.05 - Math.sin(f * Math.PI) * 0.35, z + (next[1] - z) * f);
        group.add(b2);
      }
    }
  });
  // 花境色块
  const flowerMats = [mats.red, mats.yellow, mats.orange, mats.teal];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.2;
    const r = 23.5;
    addCyl(0.55, 0.6, 0.35, Math.cos(a) * r, 0.1, Math.sin(a) * r, flowerMats[i % flowerMats.length], 7);
  }

  group.userData.extraObstacleMeshes = extraObstacleMeshes;
  group.userData.teleportPos = { x: CX, y: groundY, z: CZ + 5.8, yaw: Math.PI };
  return group;
}
