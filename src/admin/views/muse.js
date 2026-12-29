/**
 * Muse（星空）聊天助手设置页
 * 配置聊天徽章称号、回复名称、气泡背景色 / 文字颜色与 @ 回复策略，并展示连接状态
 */
import { api } from '../api.js';
import { esc, icon, toast } from '../ui.js';

const DEFAULT_CONFIG = Object.freeze({
  title: '星空',
  name: 'Muse',
  bubbleBg: '#ede9fe',
  textColor: '#4c1d95',
  mentionOnly: true,
});

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function normalizeConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rawBg = String(src.bubbleBg || '').trim();
  const rawFg = String(src.textColor || '').trim();
  return {
    title: typeof src.title === 'string' && src.title.trim() ? src.title.trim().slice(0, 8) : DEFAULT_CONFIG.title,
    name: typeof src.name === 'string' && src.name.trim() ? src.name.trim().slice(0, 16) : DEFAULT_CONFIG.name,
    bubbleBg: HEX_COLOR_RE.test(rawBg) ? rawBg.toLowerCase() : DEFAULT_CONFIG.bubbleBg,
    textColor: HEX_COLOR_RE.test(rawFg) ? rawFg.toLowerCase() : DEFAULT_CONFIG.textColor,
    mentionOnly: src.mentionOnly !== false,
  };
}

function fmtTime(ts) {
  const n = Number(ts) || 0;
  if (!n) return '—';
  try {
    return new Date(n).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return '—';
  }
}

export function mountMuseView(container, ctx) {
  let disposed = false;
  let statusTimer = null;
  let saving = false;
  let config = { ...DEFAULT_CONFIG };
  let status = {
    connected: false,
    channelEnabled: false,
    connectedAt: 0,
    lastSeenAt: 0,
    lastConnectedAt: 0,
    lastDisconnectedAt: 0,
  };

  container.innerHTML = `
    <div class="stack" data-muse-root>
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${icon('chat')} Muse（星空）聊天助手</h3>
            <p class="card-subtitle">Muse 通过服务器环境变量 BOT_KEY 提供的密钥直连游戏服务端，在全城频道收发消息；后台仅管理聊天展示样式与 @ 回复规则，密钥不在后台保存或展示</p>
          </div>
          <div class="row" style="gap:8px;align-items:center;">
            <span class="pill pill-muted" data-muse-status-pill>检测连接中...</span>
            <button type="button" class="btn btn-sm btn-ghost" data-muse-refresh>${icon('refresh', 'icon-sm')} 刷新状态</button>
          </div>
        </div>
        <div class="card-body">
          <div class="loading-line" data-muse-loading>正在加载 Muse 配置...</div>
          <div data-muse-content hidden></div>
        </div>
      </div>
    </div>
  `;

  const statusPillEl = container.querySelector('[data-muse-status-pill]');
  const loadingEl = container.querySelector('[data-muse-loading]');
  const contentEl = container.querySelector('[data-muse-content]');
  const refreshBtn = container.querySelector('[data-muse-refresh]');

  function renderStatus() {
    if (!statusPillEl) return;
    if (!status.channelEnabled) {
      statusPillEl.className = 'pill pill-danger';
      statusPillEl.textContent = '未配置密钥（BOT_KEY 未设置或格式不合法）';
      return;
    }
    if (status.connected) {
      statusPillEl.className = 'pill pill-success';
      statusPillEl.textContent = `Muse 已连接 · ${fmtTime(status.connectedAt)}`;
      return;
    }
    statusPillEl.className = 'pill pill-muted';
    statusPillEl.textContent = status.lastDisconnectedAt
      ? `Muse 未连接 · 上次断开 ${fmtTime(status.lastDisconnectedAt)}`
      : 'Muse 未连接';
  }

  function renderPreview(draft) {
    const previewEl = contentEl.querySelector('[data-muse-preview]');
    if (!previewEl) return;
    const style = normalizeConfig(draft);
    previewEl.style.background = style.bubbleBg;
    previewEl.style.color = style.textColor;
    previewEl.innerHTML = `
      <span style="display:inline-block;margin-right:5px;padding:1px 5px;border-radius:4px;font-size:10px;font-weight:900;vertical-align:1px;background:#00b894;color:#ffffff;">全城</span>
      <span style="display:inline-block;margin-right:4px;padding:0 5px;border-radius:4px;font-size:9.5px;font-weight:900;vertical-align:1px;background:#14181f;color:#ccf73a;">${esc(style.title)}</span>
      <span style="font-weight:900;margin-right:4px;">${esc(style.name)}:</span><span>你好呀，柳州的朋友们！</span>
    `;
  }

  function readForm() {
    const title = (contentEl.querySelector('[data-muse-title]')?.value || '').trim();
    const name = (contentEl.querySelector('[data-muse-name]')?.value || '').trim();
    const bubbleBg = (contentEl.querySelector('[data-muse-bubble]')?.value || '').trim().toLowerCase();
    const textColor = (contentEl.querySelector('[data-muse-text]')?.value || '').trim().toLowerCase();
    const mentionOnly = Boolean(contentEl.querySelector('[data-muse-mention]')?.checked);
    return { title, name, bubbleBg, textColor, mentionOnly };
  }

  function renderContent() {
    loadingEl.hidden = true;
    contentEl.hidden = false;
    contentEl.innerHTML = `
      <div class="stack-sm">
        <div class="form-grid">
          <div class="field">
            <label class="field-label">称号徽章（最多 8 字）</label>
            <input type="text" class="input" maxlength="8" data-muse-title value="${esc(config.title)}" placeholder="星空" />
            <div class="field-help">显示在聊天消息最前面的身份徽章，替代普通玩家的「居民 / 游客」标签</div>
          </div>
          <div class="field">
            <label class="field-label">回复名称（最多 16 字）</label>
            <input type="text" class="input" maxlength="16" data-muse-name value="${esc(config.name)}" placeholder="Muse" />
            <div class="field-help">聊天中显示的名字</div>
          </div>
          <div class="field">
            <label class="field-label">气泡背景色（#rrggbb）</label>
            <div class="row" style="gap:8px;">
              <input type="color" data-muse-bubble-pick value="${esc(config.bubbleBg)}" style="width:46px;height:36px;border:none;background:none;cursor:pointer;" />
              <input type="text" class="input mono" maxlength="7" data-muse-bubble value="${esc(config.bubbleBg)}" placeholder="#ede9fe" />
            </div>
          </div>
          <div class="field">
            <label class="field-label">文字颜色（#rrggbb）</label>
            <div class="row" style="gap:8px;">
              <input type="color" data-muse-text-pick value="${esc(config.textColor)}" style="width:46px;height:36px;border:none;background:none;cursor:pointer;" />
              <input type="text" class="input mono" maxlength="7" data-muse-text value="${esc(config.textColor)}" placeholder="#4c1d95" />
            </div>
          </div>
        </div>

        <div class="row-between" style="padding:11px 13px;border-radius:10px;background:var(--lz-surface-soft);border:1.5px solid var(--adm-border);">
          <div>
            <div style="font-weight:800;">@ 回复模式（仅被 @ 时转发）</div>
            <div class="field-help">开启：全城消息里 @星空 / @Muse（或提到星空、Muse）时才转发给 Muse 回复；关闭：全城所有消息全部转发给 Muse</div>
          </div>
          <label class="switch">
            <input type="checkbox" data-muse-mention ${config.mentionOnly ? 'checked' : ''} />
            <span class="switch-track"></span>
          </label>
        </div>

        <div style="padding:12px 14px;border-radius:10px;border:1.5px dashed var(--adm-border);background:var(--lz-white,#fff);">
          <div class="field-label" style="margin-bottom:8px;">聊天列表样式预览</div>
          <div data-muse-preview style="font-size:12px;line-height:1.5;padding:6px 9px;border-radius:8px;border:1.5px solid rgba(20,24,31,.18);word-break:break-word;"></div>
        </div>

        <div class="row" style="justify-content:flex-end;padding-top:10px;border-top:2px solid var(--adm-border);">
          <button type="button" class="btn btn-primary" data-muse-save>${icon('send', 'icon-sm')} 保存并实时同步全服</button>
        </div>
      </div>
    `;

    const titleInp = contentEl.querySelector('[data-muse-title]');
    const nameInp = contentEl.querySelector('[data-muse-name]');
    const bubbleInp = contentEl.querySelector('[data-muse-bubble]');
    const bubblePick = contentEl.querySelector('[data-muse-bubble-pick]');
    const textInp = contentEl.querySelector('[data-muse-text]');
    const textPick = contentEl.querySelector('[data-muse-text-pick]');
    const mentionInp = contentEl.querySelector('[data-muse-mention]');
    const saveBtn = contentEl.querySelector('[data-muse-save]');

    const syncPreview = () => renderPreview(readForm());
    titleInp.addEventListener('input', syncPreview);
    nameInp.addEventListener('input', syncPreview);
    mentionInp.addEventListener('change', syncPreview);
    bubblePick.addEventListener('input', () => {
      bubbleInp.value = bubblePick.value;
      syncPreview();
    });
    bubbleInp.addEventListener('input', () => {
      const v = bubbleInp.value.trim().toLowerCase();
      if (HEX_COLOR_RE.test(v)) bubblePick.value = v;
      syncPreview();
    });
    textPick.addEventListener('input', () => {
      textInp.value = textPick.value;
      syncPreview();
    });
    textInp.addEventListener('input', () => {
      const v = textInp.value.trim().toLowerCase();
      if (HEX_COLOR_RE.test(v)) textPick.value = v;
      syncPreview();
    });

    saveBtn.addEventListener('click', async () => {
      if (saving) return;
      const form = readForm();
      if (!form.title) return toast('称号不能为空（最多 8 个字）', 'error');
      if (!form.name) return toast('回复名称不能为空（最多 16 个字）', 'error');
      if (!HEX_COLOR_RE.test(form.bubbleBg)) return toast('气泡背景色格式不正确，需为 #rrggbb', 'error');
      if (!HEX_COLOR_RE.test(form.textColor)) return toast('文字颜色格式不正确，需为 #rrggbb', 'error');
      saving = true;
      saveBtn.disabled = true;
      try {
        const res = await api.put('/api/admin/muse/config', form);
        if (disposed) return;
        config = normalizeConfig(res.config);
        renderContent();
        renderStatus();
        toast('Muse 聊天样式已保存并同步全服', 'success');
      } catch (err) {
        if (!disposed) toast(err?.message || '保存 Muse 配置失败', 'error');
      } finally {
        saving = false;
        if (!disposed) {
          const btn = contentEl.querySelector('[data-muse-save]');
          if (btn) btn.disabled = false;
        }
      }
    });

    syncPreview();
  }

  async function loadStatusOnly() {
    try {
      const res = await api.get('/api/admin/muse/config');
      if (disposed) return;
      if (res?.status) {
        status = { ...status, ...res.status };
        renderStatus();
      }
    } catch {
      // 轮询失败不打断页面
    }
  }

  async function loadAll() {
    try {
      const res = await api.get('/api/admin/muse/config');
      if (disposed) return;
      config = normalizeConfig(res?.config);
      if (res?.status) status = { ...status, ...res.status };
      renderStatus();
      renderContent();
    } catch (err) {
      if (disposed) return;
      loadingEl.textContent = `加载 Muse 配置失败：${err?.message || err}`;
    }
  }

  refreshBtn.addEventListener('click', () => {
    void loadStatusOnly();
  });

  renderStatus();
  void loadAll();
  statusTimer = setInterval(() => {
    if (!disposed) void loadStatusOnly();
  }, 10000);

  return {
    refresh: () => {
      void loadAll();
    },
    destroy: () => {
      disposed = true;
      if (statusTimer) {
        clearInterval(statusTimer);
        statusTimer = null;
      }
    },
  };
}
