/**
 * 新区（阳和 / 古亭山 / 柳江东北段）场景触发点。
 * 玩家进入对应范围时给出一次场景导览提示，与地图传送点共用坐标，便于发现新区地标。
 */
const NEW_AREA_SPOTS = Object.freeze([
  { id: 'yanghe-industry', x: 5659, z: 2906, r: 60, title: '阳和工业新区', text: '阳和大道 · 现代工业厂房与园区路网' },
  { id: 'guting-community', x: 7000, z: 300, r: 60, title: '古亭片区', text: '古亭大道 · 高层住宅与古亭街区' },
  { id: 'sanmenjiang-bridge', x: 8390, z: -3170, r: 70, title: '三门江大桥', text: '柳江东北段 · 跨江大桥与滨江护栏步道' },
  { id: 'yanghe-south-riverside', x: 4890, z: 5140, r: 60, title: '阳和南路江畔', text: '柳江阳和村滨江段 · 沿岸步道与护栏' },
  { id: 'guting-forest-gate', x: 7955, z: -1523, r: 60, title: '古亭山森林公园北入口', text: '古亭大道北段 · 登山步道与林区' },
  { id: 'quannan-expressway', x: 10800, z: 300, r: 80, title: '泉南高速沿线', text: '古亭山东麓观景点 · 高速与山林交界' },
  { id: 'yanghe-village', x: 4966, z: 5595, r: 80, title: '阳和村', text: '柳江弯道旁的滨江村落' },
  { id: 'gutinghsan', x: 10240, z: -1120, r: 140, title: '古亭山森林公园', text: '古亭山山顶 · 俯瞰柳东与柳江' },
  { id: 'jinglan-campground', x: 5393, z: 399, r: 55, title: '静兰梦田湾露营地', text: '静兰滨江 · 小型游乐园与露营营地' },
  { id: 'sanmenjiang-tunnel-entrance', x: 10409, z: -3569, r: 60, title: '三门江隧道入口', text: '曙光大道 · 穿越古亭山体前往柳东' },
  { id: 'sanmenjiang-tunnel-exit', x: 9227, z: -2934, r: 60, title: '三门江隧道出口', text: '曙光大道 · 出隧道后通往三门江大桥' },
  { id: 'dushan-park', x: 5596, z: -448, r: 90, title: '独凳山公园', text: '古亭片区 · 城市山地公园' },
  { id: 'gushan-park', x: 7385, z: 627, r: 90, title: '鼓山公园', text: '古亭片区 · 人工湖、鼓山亭与大鼓雕塑' },
  { id: 'yanghe-interchange', x: 6480, z: 1248, r: 95, title: '阳和立交桥', text: '古亭大道 · 双层全互通立交与紫荆花匝道' },
  { id: 'jishan', x: 3155, z: 5606, r: 120, title: '鸡山', text: '柳州南部 · 鸡山观景点' },
]);

export function createNewAreaTriggers({ hud } = {}) {
  const visited = new Set();
  let acc = 0;

  function update(dt, pos) {
    if (!pos) return;
    acc += dt;
    if (acc < 0.4) return;
    acc = 0;
    for (const spot of NEW_AREA_SPOTS) {
      if (visited.has(spot.id)) continue;
      const dx = pos.x - spot.x;
      const dz = pos.z - spot.z;
      if (dx * dx + dz * dz > spot.r * spot.r) continue;
      visited.add(spot.id);
      hud?.toast?.(`已进入 · ${spot.title}（${spot.text}）`, 3200);
    }
  }

  return {
    update,
    reset: () => visited.clear(),
    getVisited: () => [...visited],
  };
}
