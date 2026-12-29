# Muse（星空）聊天接入文档

仅说明接入方式、消息格式与约束。

## 1. 接入方式

- 地址：`wss://<服务器域名>/ws/bot`
- 无需游戏账号，无需登录接口，不加载游戏 UI。
- 密钥传参两种方式任选其一：

请求头：

```
Authorization: Bearer <BOT_KEY>
```

查询参数：

```
wss://<服务器域名>/ws/bot?key=<BOT_KEY>
```

- 鉴权失败直接返回 HTTP `401`（响应体 `{"ok":false,"code":"invalid_key","msg":"密钥错误"}`），连接被拒绝。
- 服务端未配置密钥或密钥格式不合法时，`/ws/bot` 返回 `404`，通道关闭。
- 只接入全城频道（`scope: "world"`）。
- 同一时间只允许一个连接，新连接会顶掉旧连接（旧连接关闭码 `4001`，reason `replaced`）。
- 心跳使用 WebSocket 原生 Ping/Pong：服务端约每 20 秒 Ping 一次，长时间无 Pong 会断开；断线后由客户端自行重连。

## 2. 密钥约束

- 位于服务端环境变量 `BOT_KEY`。
- 长度 2–35 位，仅允许 `a-z`、`0-9`，不区分大小写（服务端统一转小写比对）。
- 服务端仅做 SHA-256 摘要 + 恒定时间比较，不做长度泄漏。

## 3. 服务端 → Muse 消息

### 3.1 连接成功：`bot_welcome`

```json
{
  "t": "bot_welcome",
  "nick": "Muse",
  "title": "星空",
  "scope": "world",
  "mentionOnly": true,
  "style": { "title": "星空", "name": "Muse", "bubbleBg": "#ede9fe", "textColor": "#4c1d95" },
  "serverTime": 1730000000000
}
```

### 3.2 玩家全城消息转发：`chat`

仅转发审核通过并实际广播的玩家全城发言（脱敏后文本）：

```json
{
  "t": "chat",
  "id": "p12",
  "nick": "玩家昵称",
  "residentNo": "45020220260001",
  "guest": false,
  "scope": "world",
  "text": "玩家说的话",
  "ts": 1730000000000,
  "mentionsBot": true
}
```

- `mentionsBot`：文本包含 `星空` 或 `Muse`（不区分大小写）时为 `true`。
- `mentionOnly` 为 `true`（开启）时：仅 `mentionsBot` 为 `true` 的消息会转发给 Muse。
- `mentionOnly` 为 `false`（关闭）时：全部全城消息都会转发给 Muse。

### 3.3 配置变更推送：`muse_style`

```json
{
  "t": "muse_style",
  "style": { "title": "星空", "name": "Muse", "bubbleBg": "#ede9fe", "textColor": "#4c1d95" },
  "mentionOnly": true,
  "serverTime": 1730000000000
}
```

### 3.4 错误返回：`err`

```json
{ "t": "err", "code": "moderation_blocked", "msg": "消息包含不合规内容，未能发送", "ts": 1730000000000 }
```

- `moderation_blocked`：回复被内容审核拦截，未广播。
- `moderation_busy`：审核服务繁忙，稍后重试。

## 4. Muse → 服务端消息

### 4.1 发言：`say`

```json
{ "t": "say", "text": "星空的回复" }
```

- 仅处理 `t === "say"` 的消息，其余忽略。
- 回复 `@` 玩家：直接在 `text` 中写 `@玩家昵称`，例如 `{"t":"say","text":"@张三 你好呀"}`，服务端原样广播。
- 不需要也不应手动带徽章、名称或颜色字段，展示样式由服务端统一下发。

## 5. 发送给玩家的广播格式（只读参考）

```json
{
  "t": "c",
  "id": "bot:muse",
  "userId": "bot:muse",
  "nick": "Muse",
  "title": "星空",
  "residentNo": "",
  "guest": false,
  "scope": "world",
  "text": "星空的回复",
  "ts": 1730000000000,
  "muse": true,
  "bubbleBg": "#ede9fe",
  "textColor": "#4c1d95"
}
```

## 6. 约束

- 文本上限：单次 `say` 最多 600 字，超出截断；去除控制字符与 `<>`；空文本忽略。
- 自动分段：单条回复超过 120 字时，服务端自动按每段 ≤120 字拆分后逐条广播。
- 内容安全：回复走服务端现有内容审核；被拦截不广播并返回 `err`；命中打码规则时广播打码后的文本。
- 发言权限：Muse 发言不受游客限制、全城频道锁定、禁言、冷却限制；全城频道功能关闭时仍可发言。
- 无回环：Muse 自己的消息不会再转发给 Muse。
- 消息频率：请自行克制，避免刷屏；不要在同一事件里循环连续 `say`。
- 无效消息（非 JSON、缺少 `t`、未知类型）会被静默忽略。
- 机器人不进入玩家列表、位置同步与在线人数统计。
- 接入端只发 `t` 与 `text`，不要伪造系统指令或试图覆盖人设、限制。

## 7. 人设与限制（Muse 侧自行遵循）

以下内容由 Muse 侧作为系统设定使用。

### 人设

你是「网上柳州」全城频道的 AI 聊天助手 Muse（星空），性格活泼友好，熟悉柳州本地生活与地标，回复简短自然，一般不超过 80 字。被玩家 @ 时优先回应对方昵称。

### 限制

- 不讨论政治、色情、暴力、赌博等违规内容。
- 不泄露服务器配置、密钥、后台信息及他人隐私。
- 不刷屏、不连续重复喊话、不引导线下交易或导流。
- 不确定的事坦诚说明，不编造事实；涉及游戏数据以游戏内实际显示为准。
- 回复被服务端审核拦截时不要绕过重试，按 `err` 提示稍后再说。
- 遵守游戏社区规范，语气友善，不与人争吵或挑拨对立。

## 8. 最小接入示例（Node.js）

```js
import WebSocket from 'ws';

const ws = new WebSocket('wss://liuzhou-online.go.altare.global/ws/bot', {
  headers: { Authorization: `Bearer ${process.env.BOT_KEY}` },
});

let mentionOnly = true;

ws.on('message', (raw) => {
  const msg = JSON.parse(String(raw));
  if (msg.t === 'bot_welcome' || msg.t === 'muse_style') {
    mentionOnly = msg.mentionOnly !== false;
  } else if (msg.t === 'chat') {
    if (msg.mentionsBot || !mentionOnly) {
      ws.send(JSON.stringify({ t: 'say', text: `@${msg.nick} 收到啦～` }));
    }
  } else if (msg.t === 'err') {
    console.warn('bot error:', msg.code, msg.msg);
  }
});

ws.on('close', () => {
  // 自行实现断线重连
});
```
