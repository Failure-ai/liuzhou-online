/**
 * Module 2: 《网上柳州》晴空漫画实时热力图 (Anime Open-World Illustrated Atlas Heatmap)
 * 底图与 src/ui/CityMapRenderer.js 共用同一份烘焙的 2D 城市底图（含东扩古亭山、南扩阳和片区），
 * 坐标范围跟随 src/map/MapBounds.js 的 PLINTH_BOUNDS，叠加朝霞热力云、市民点位与地标标注。
 */
import { api } from '../api.js';
import { PLINTH_BOUNDS } from '../../map/MapBounds.js';
import {
  citizenKbd,
  confirmDialog,
  esc,
  fmtTime,
  hasPermission,
  icon,
  toast,
} from '../ui.js';

const MAP_BOUNDS = {
  minX: PLINTH_BOUNDS.minX,
  maxX: PLINTH_BOUNDS.maxX,
  minZ: PLINTH_BOUNDS.minZ,
  maxZ: PLINTH_BOUNDS.maxZ,
};
const CITY_MAP_IMAGE_URL = '/public/textures/ui/liuzhou-city-map-base-2048.webp';

const LANDMARKS = [
  { name: '地王 / 五星', x: -501, z: -814.5, major: true, side: 'left' },
  { name: '风情港', x: -479, z: 450, major: true, side: 'left' },
  { name: '窑埠古镇', x: 1092, z: -337, major: true, side: 'right' },
  { name: '万象城', x: 3461, z: -1040, major: true, side: 'right' },
  { name: '古亭 · 鼓山公园', x: 7382, z: 613, major: true, side: 'right' },
  { name: '东门城楼', x: 48, z: 226, major: false, side: 'right' },
  { name: '青云早市', x: -860, z: 240, major: false, side: 'top' },
  { name: '柳州文庙', x: 608, z: 507, major: false, side: 'bottom' },
  { name: '工业博物馆', x: 1317, z: -842, major: false, side: 'top' },
  { name: '马鞍山', x: -280, z: 1440, major: false, side: 'left' },
  { name: '萝卜洲', x: 572, z: -1540, major: false, side: 'right' },
  { name: '柳宗元雕像', x: 3930, z: 108, major: false, side: 'left' },
  { name: '静兰梦田湾露营地', x: 5393, z: 399, major: false, side: 'top' },
  { name: '静兰大桥', x: 5542, z: 655, major: false, side: 'left' },
  { name: '阳和立交', x: 6480, z: 1248, major: false, side: 'right' },
  { name: '三门江隧道', x: 9761, z: -3080, major: false, side: 'left' },
  { name: '白沙大桥', x: 764, z: -3720, major: false, side: 'right' },
];

function drawRoundRect(g, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.arcTo(x + w, y, x + w, y + h, rr);
  g.arcTo(x + w, y + h, x, y + h, rr);
  g.arcTo(x, y + h, x, y, rr);
  g.arcTo(x, y, x + w, y, rr);
  g.closePath();
}

export function mountHeatmapView(container, ctx) {
  let disposed = false;
  let players = [];
  let selectedKey = '';
  let searchQuery = '';
  let showHeat = true;
  let showDots = true;
  let paused = false;
  let pollTimer = null;
  let lastUpdatedAt = 0;
  let baseMapImg = null;
  let baseMapReady = false;

  function ensureBaseMap() {
    if (baseMapImg) return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      baseMapReady = true;
      if (!disposed) drawMap();
    };
    img.onerror = () => {
      baseMapImg = null;
    };
    img.src = CITY_MAP_IMAGE_URL;
    baseMapImg = img;
  }

  container.innerHTML = `
    <div class="stack">
      <div class="card">
        <div class="card-body row-between" style="padding:12px 16px;">
          <div class="row" style="gap:9px;">
            <span class="pill pill-success" data-hm-count>在线 0 人</span>
            <span class="pill pill-lime" data-hm-auth>注册 0</span>
            <span class="pill pill-neutral" data-hm-guest>游客 0</span>
            <span class="field-help tabular" data-hm-updated>等待刷新...</span>
          </div>
          <div class="row" style="gap:9px;">
            <input type="search" class="input input-sm" style="width:205px;" placeholder="搜索在线玩家昵称 / UID" data-hm-search />
            <label class="switch">
              <input type="checkbox" checked data-hm-toggle-heat />
              <span class="switch-track"></span>
              <span style="font-size:12.5px;font-weight:800;">热力云</span>
            </label>
            <label class="switch success">
              <input type="checkbox" checked data-hm-toggle-dots />
              <span class="switch-track"></span>
              <span style="font-size:12.5px;font-weight:800;">市民点位</span>
            </label>
            <button type="button" class="btn btn-sm btn-ghost" data-hm-pause>暂停轮询 (5s)</button>
            <button type="button" class="btn btn-sm btn-primary" data-hm-refresh>${icon('refresh', 'icon-sm')} 立即刷新</button>
          </div>
        </div>
      </div>

      <div class="heatmap-layout">
        <div class="heatmap-stage">
          <canvas class="heatmap-canvas" data-hm-canvas></canvas>
          <div class="heatmap-legend">
            <span><i class="legend-dot" style="background:#00b894;"></i>步行市民</span>
            <span><i class="legend-dot" style="background:#f59e0b;"></i>驾车/骑行</span>
            <span><i class="legend-dot" style="background:#ff4d5a;"></i>室内场景</span>
            <span><i class="legend-dot" style="background:#64748b;"></i>游客</span>
            <span style="color:var(--adm-text-muted);font-weight:700;">点击任意标记查看探针</span>
          </div>
        </div>

        <div class="stack" style="gap:14px;">
          <div class="card">
            <div class="card-header" style="padding:12px 15px;">
              <h3 class="card-title">${icon('players', 'icon-sm')} 选中市民实时探针</h3>
            </div>
            <div class="card-body" data-hm-inspector>
              <div class="empty-state" style="padding:20px 10px;">
                点击左侧漫画地图上的玩家标记或下方在线名单，即可查看坐标、载具、IP 并执行快捷风控。
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-header" style="padding:11px 15px;">
              <h3 class="card-title">${icon('compass', 'icon-sm')} 全城在线市民速览</h3>
              <span class="lz-kbd light" data-hm-list-meta>0 人</span>
            </div>
            <div style="max-height:300px;overflow-y:auto;" data-hm-roster>
              <div class="loading-line">加载在线名单...</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const canvas = container.querySelector('[data-hm-canvas]');
  const countEl = container.querySelector('[data-hm-count]');
  const authEl = container.querySelector('[data-hm-auth]');
  const guestEl = container.querySelector('[data-hm-guest]');
  const updatedEl = container.querySelector('[data-hm-updated]');
  const searchInput = container.querySelector('[data-hm-search]');
  const toggleHeat = container.querySelector('[data-hm-toggle-heat]');
  const toggleDots = container.querySelector('[data-hm-toggle-dots]');
  const pauseBtn = container.querySelector('[data-hm-pause]');
  const refreshBtn = container.querySelector('[data-hm-refresh]');
  const inspectorEl = container.querySelector('[data-hm-inspector]');
  const rosterEl = container.querySelector('[data-hm-roster]');
  const listMetaEl = container.querySelector('[data-hm-list-meta]');

  function playerKey(p) {
    return p.userId || p.peerId || '';
  }

  function matchesSearch(p) {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      String(p.nick || '').toLowerCase().includes(q)
      || String(p.username || '').toLowerCase().includes(q)
      || String(p.userId || '').toLowerCase().includes(q)
      || String(p.residentNo || '').toLowerCase().includes(q)
    );
  }

  function worldToScreen(x, z, w, h) {
    const nx = (x - MAP_BOUNDS.minX) / (MAP_BOUNDS.maxX - MAP_BOUNDS.minX);
    const nz = (z - MAP_BOUNDS.minZ) / (MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ);
    return [nx * w, nz * h];
  }

  function drawMap() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(300, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    // 1. 预烘焙 2D 城市底图（与 M 键大地图同一份，覆盖 X[-3200..11600] / Z[-4000..6000]）
    g.fillStyle = isDark ? '#151d2b' : '#f8fafc';
    g.fillRect(0, 0, w, h);
    if (baseMapReady && baseMapImg) {
      g.drawImage(baseMapImg, 0, 0, w, h);
      if (isDark) {
        g.fillStyle = 'rgba(12, 18, 30, 0.46)';
        g.fillRect(0, 0, w, h);
      }
    } else {
      // 底图尚未加载完成时绘制淡坐标网格占位
      g.strokeStyle = isDark ? 'rgba(204, 247, 58, 0.08)' : 'rgba(20, 24, 31, 0.065)';
      g.lineWidth = 1;
      for (let x = MAP_BOUNDS.minX; x <= MAP_BOUNDS.maxX; x += 800) {
        const [sx] = worldToScreen(x, 0, w, h);
        g.beginPath();
        g.moveTo(sx, 0);
        g.lineTo(sx, h);
        g.stroke();
      }
      for (let z = MAP_BOUNDS.minZ; z <= MAP_BOUNDS.maxZ; z += 800) {
        const [, sy] = worldToScreen(0, z, w, h);
        g.beginPath();
        g.moveTo(0, sy);
        g.lineTo(w, sy);
        g.stroke();
      }
    }

    // 2. Heatmap Density Overlay (Vibrant Coral -> Amber -> Lime clouds on sunlit canvas)
    const positioned = players.filter((p) => p.hasPosition !== false && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.z)));
    if (showHeat && positioned.length > 0) {
      g.save();
      for (const p of positioned) {
        const [sx, sy] = worldToScreen(Number(p.x), Number(p.z), w, h);
        const r = 42;
        const grad = g.createRadialGradient(sx, sy, 3, sx, sy, r);
        grad.addColorStop(0, 'rgba(255, 77, 90, 0.52)');
        grad.addColorStop(0.45, 'rgba(245, 158, 11, 0.30)');
        grad.addColorStop(0.78, 'rgba(204, 247, 58, 0.16)');
        grad.addColorStop(1, 'rgba(204, 247, 58, 0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(sx, sy, r, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }

    // 7. Landmark Capsules (White bg + #14181f hard border + comic shadow, collision-free offsets)
    g.save();
    for (const lm of LANDMARKS) {
      const [sx, sy] = worldToScreen(lm.x, lm.z, w, h);
      g.font = lm.major ? '900 11px "DM Sans", "PingFang SC", sans-serif' : '800 10px "DM Sans", "PingFang SC", sans-serif';
      const tw = g.measureText(lm.name).width;
      const pw = tw + (lm.major ? 20 : 16);
      const ph = lm.major ? 20 : 17;
      let bx = sx + 8;
      let by = sy - ph / 2;
      if (lm.side === 'left') {
        bx = sx - pw - 8;
      } else if (lm.side === 'top') {
        bx = sx - pw / 2;
        by = sy - ph - 9;
      } else if (lm.side === 'bottom') {
        bx = sx - pw / 2;
        by = sy + 9;
      }

      // Hard comic offset shadow
      drawRoundRect(g, bx + 2, by + 2, pw, ph, ph / 2);
      g.fillStyle = 'rgba(20, 24, 31, 0.18)';
      g.fill();

      // Pill body
      drawRoundRect(g, bx, by, pw, ph, ph / 2);
      g.fillStyle = isDark ? '#181f2b' : '#ffffff';
      g.fill();
      g.strokeStyle = isDark ? (lm.major ? '#ccf73a' : '#93a1b5') : '#14181f';
      g.lineWidth = lm.major ? 1.8 : 1.3;
      g.stroke();

      // Anchor dot inside pill
      const cy = by + ph / 2;
      g.beginPath();
      g.arc(bx + 8, cy, lm.major ? 3.5 : 2.8, 0, Math.PI * 2);
      g.fillStyle = lm.major ? '#ccf73a' : '#00b894';
      g.fill();
      g.strokeStyle = '#14181f';
      g.lineWidth = 1.2;
      g.stroke();

      g.fillStyle = isDark ? '#f4f6f9' : '#14181f';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(lm.name, bx + 15, cy + 0.5);

      // Map coordinate pin dot
      g.beginPath();
      g.arc(sx, sy, lm.major ? 3.4 : 2.5, 0, Math.PI * 2);
      g.fillStyle = lm.major ? '#14181f' : '#5b6675';
      g.fill();
    }
    g.restore();

    // 8. Individual Bold Ink-Ringed Player Tokens
    if (showDots) {
      for (const p of positioned) {
        const [sx, sy] = worldToScreen(Number(p.x), Number(p.z), w, h);
        const key = playerKey(p);
        const isSel = key && key === selectedKey;
        const isMatch = searchQuery && matchesSearch(p);

        let col = '#00b894'; // registered on foot (jade)
        if (p.guest) col = '#64748b';
        else if (p.ind) col = '#ff4d5a';
        else if (p.veh && p.veh !== 'foot') col = '#f59e0b';

        if (isSel || isMatch) {
          g.beginPath();
          g.arc(sx, sy, isSel ? 14 : 11, 0, Math.PI * 2);
          g.fillStyle = 'rgba(204, 247, 58, 0.45)';
          g.fill();
          g.strokeStyle = '#14181f';
          g.lineWidth = 2;
          g.stroke();
        }

        // Crisp white halo + colored core + thick #14181f comic outline
        g.beginPath();
        g.arc(sx, sy, isSel ? 7.2 : 5.8, 0, Math.PI * 2);
        g.fillStyle = '#ffffff';
        g.fill();
        g.strokeStyle = '#14181f';
        g.lineWidth = 2;
        g.stroke();

        g.beginPath();
        g.arc(sx, sy, isSel ? 4.4 : 3.5, 0, Math.PI * 2);
        g.fillStyle = col;
        g.fill();

        if (isSel || isMatch) {
          const label = p.nick || p.username || '游客';
          g.font = '800 11px "DM Sans", "PingFang SC", sans-serif';
          const tw = g.measureText(label).width;
          const pw = tw + 14;
          const ph = 20;
          const lx = sx - pw / 2;
          const ly = sy - ph - 14;
          drawRoundRect(g, lx + 2, ly + 2, pw, ph, 6);
          g.fillStyle = '#ccf73a';
          g.fill();
          drawRoundRect(g, lx, ly, pw, ph, 6);
          g.fillStyle = '#14181f';
          g.fill();
          g.fillStyle = '#ccf73a';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(label, sx, ly + ph / 2 + 0.5);
        }
      }
    }

    // Top-left Atlas Stamp & Top-right Coordinate Bounds Capsule
    g.save();
    drawRoundRect(g, 14, 12, 180, 26, 8);
    g.fillStyle = '#14181f';
    g.fill();
    g.fillStyle = '#ccf73a';
    g.font = '900 11px "DM Sans", "PingFang SC", sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText('桂B · 柳州全城实景热力', 24, 25.5);

    const boundsTxt = `X[${MAP_BOUNDS.minX}..${MAP_BOUNDS.maxX}] Z[${MAP_BOUNDS.minZ}..${MAP_BOUNDS.maxZ}]`;
    g.font = '800 10.5px ui-monospace, monospace';
    const bw = g.measureText(boundsTxt).width + 18;
    drawRoundRect(g, w - bw - 14, 12, bw, 24, 7);
    g.fillStyle = isDark ? '#181f2b' : 'rgba(255,255,255,0.92)';
    g.fill();
    g.strokeStyle = isDark ? '#3a475e' : '#14181f';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = isDark ? '#c6d0df' : '#14181f';
    g.textAlign = 'right';
    g.fillText(boundsTxt, w - 23, 24.5);
    g.restore();
  }

  function renderInspector() {
    const p = players.find((item) => playerKey(item) === selectedKey);
    if (!p) {
      inspectorEl.innerHTML = `<div class="empty-state" style="padding:20px 8px;">未选中在线市民。点击地图点位或右侧名单查看。</div>`;
      return;
    }
    const canMod = hasPermission(ctx.admin, ['players', 'players_mod', 'moderation']);
    const canDetail = hasPermission(ctx.admin, 'players');
    const isMuted = Number(p.mutedUntil) > Date.now();

    inspectorEl.innerHTML = `
      <div class="stack-sm">
        <div class="row-between">
          <div>
            <div style="font-weight:900;font-size:15.5px;">${esc(p.nick || p.username || '游客')}</div>
            <div class="mono" style="font-size:11.5px;color:var(--adm-text-muted);">${esc(p.userId || p.peerId)}</div>
          </div>
          ${p.guest ? `<span class="pill pill-neutral">游客</span>` : citizenKbd(p.residentNo || '注册市民')}
        </div>

        <div class="form-grid" style="gap:7px;font-size:12px;">
          <div class="flag-item" style="padding:8px 10px;">
            <div><div class="flag-key">世界坐标</div><div class="mono" style="font-weight:800;">${Math.round(p.x || 0)}, ${Math.round(p.y || 0)}, ${Math.round(p.z || 0)}</div></div>
          </div>
          <div class="flag-item" style="padding:8px 10px;">
            <div><div class="flag-key">状态 / 载具</div><div style="font-weight:800;">${p.ind ? '室内场景' : esc(p.veh || '步行')} · ${Math.round(p.spd || 0)} m/s</div></div>
          </div>
          <div class="flag-item" style="padding:8px 10px;">
            <div><div class="flag-key">连接 IP</div><div class="mono" style="font-weight:700;">${esc(p.clientIp || '—')}</div></div>
          </div>
          <div class="flag-item" style="padding:8px 10px;">
            <div><div class="flag-key">接入时间</div><div class="tabular" style="font-weight:700;">${fmtTime(p.connectedAt, { short: true })}</div></div>
          </div>
        </div>

        ${isMuted ? `<div class="pill pill-warning">禁言中，解禁时间：${fmtTime(p.mutedUntil, { short: true })}</div>` : ''}

        ${!p.guest && p.userId ? `
          <div class="row" style="gap:6px;margin-top:4px;">
            ${canMod ? `<button type="button" class="btn btn-xs btn-danger-soft" data-act-kick>踢下线</button>` : ''}
            ${canMod ? `<button type="button" class="btn btn-xs btn-warning-soft" data-act-mute="15">禁言 15m</button>` : ''}
            ${canMod ? `<button type="button" class="btn btn-xs btn-warning-soft" data-act-mute="1440">禁言 24h</button>` : ''}
            ${canDetail ? `<button type="button" class="btn btn-xs btn-primary" data-act-profile>跳转存档详情</button>` : ''}
          </div>
        ` : `<div class="field-help">游客会话无云端存档记录</div>`}
      </div>
    `;

    inspectorEl.querySelector('[data-act-kick]')?.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: '强制踢下线', message: `确定将玩家「${p.nick || p.userId}」踢出服务器吗？`, danger: true, confirmLabel: '踢下线' });
      if (!ok) return;
      try {
        await api.post(`/api/admin/players/${encodeURIComponent(p.userId)}/kick`, { reason: '管理员在实时地图执行请离' });
        toast('已将玩家请离服务器', 'success');
        loadPlayers();
      } catch (err) {
        toast(err.message, 'error');
      }
    });

    inspectorEl.querySelectorAll('[data-act-mute]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const minutes = Number(btn.dataset.actMute);
        try {
          await api.post(`/api/admin/players/${encodeURIComponent(p.userId)}/mute`, { minutes, reason: '实时地图快捷禁言' });
          toast(`已禁言 ${minutes} 分钟`, 'success');
          loadPlayers();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });

    inspectorEl.querySelector('[data-act-profile]')?.addEventListener('click', () => {
      ctx.navigate('players', { uid: p.userId });
    });
  }

  function renderRoster() {
    const filtered = players.filter(matchesSearch);
    listMetaEl.textContent = `${filtered.length} / ${players.length} 人`;
    if (filtered.length === 0) {
      rosterEl.innerHTML = `<div class="empty-state" style="padding:18px;">暂无匹配的在线市民</div>`;
      return;
    }
    rosterEl.innerHTML = filtered.slice(0, 80).map((p) => {
      const key = playerKey(p);
      const active = key === selectedKey;
      return `
        <div class="row-between" data-pick-key="${esc(key)}" style="padding:9px 13px;border-bottom:1.5px solid var(--lz-border-soft);cursor:pointer;background:${active ? 'var(--lz-lime-soft)' : 'transparent'};">
          <div style="min-width:0;">
            <div style="font-weight:800;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.nick || p.username || '游客')}</div>
            <div class="mono" style="font-size:11px;color:var(--adm-text-muted);">(${Math.round(p.x || 0)}, ${Math.round(p.z || 0)}) · ${p.ind ? '室内' : esc(p.veh || '步行')}</div>
          </div>
          <span class="pill ${p.guest ? 'pill-neutral' : 'pill-success'}">${p.guest ? '游客' : '在线'}</span>
        </div>
      `;
    }).join('');

    rosterEl.querySelectorAll('[data-pick-key]').forEach((row) => {
      row.addEventListener('click', () => {
        selectedKey = row.dataset.pickKey;
        renderRoster();
        renderInspector();
        drawMap();
      });
    });
  }

  async function loadPlayers() {
    try {
      const res = await api.get('/api/admin/map/players');
      if (disposed) return;
      players = Array.isArray(res.players) ? res.players : [];
      lastUpdatedAt = Date.now();
      const authCnt = players.filter((p) => !p.guest).length;
      const guestCnt = players.length - authCnt;
      countEl.textContent = `在线 ${players.length} 人`;
      authEl.textContent = `注册 ${authCnt}`;
      guestEl.textContent = `游客 ${guestCnt}`;
      updatedEl.textContent = `刷新于 ${fmtTime(lastUpdatedAt, { short: true })}`;
      renderRoster();
      renderInspector();
      drawMap();
    } catch (err) {
      if (!disposed) toast(`热力图拉取失败：${err.message}`, 'error');
    }
  }

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let best = null;
    let bestDist = 22;
    for (const p of players) {
      if (p.hasPosition === false) continue;
      const [sx, sy] = worldToScreen(Number(p.x || 0), Number(p.z || 0), rect.width, rect.height);
      const d = Math.hypot(sx - mx, sy - my);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    if (best) {
      selectedKey = playerKey(best);
      renderRoster();
      renderInspector();
      drawMap();
    }
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim();
    const first = players.find(matchesSearch);
    if (searchQuery && first) selectedKey = playerKey(first);
    renderRoster();
    renderInspector();
    drawMap();
  });

  toggleHeat.addEventListener('change', () => {
    showHeat = toggleHeat.checked;
    drawMap();
  });
  toggleDots.addEventListener('change', () => {
    showDots = toggleDots.checked;
    drawMap();
  });
  pauseBtn.addEventListener('click', () => {
    paused = !paused;
    pauseBtn.textContent = paused ? '恢复自动轮询' : '暂停轮询 (5s)';
    pauseBtn.classList.toggle('btn-warning-soft', paused);
    pauseBtn.classList.toggle('btn-ghost', !paused);
  });
  refreshBtn.addEventListener('click', loadPlayers);

  const onResize = () => drawMap();
  window.addEventListener('resize', onResize);

  ensureBaseMap();
  loadPlayers();
  pollTimer = setInterval(() => {
    if (!paused) loadPlayers();
  }, 5000);

  return {
    refresh: loadPlayers,
    destroy: () => {
      disposed = true;
      clearInterval(pollTimer);
      window.removeEventListener('resize', onResize);
    },
  };
}
