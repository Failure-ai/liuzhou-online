<div align="center">

## 🚀 我在Railway上的部署(0成本-测试中)

[![在线体验](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-%E7%82%B9%E6%88%91%E8%BF%9B%E6%9C%8D-6b46c1?logo=railway&logoColor=white)](https://liuzhou-online.up.railway.app)
[![已连续运行](https://img.shields.io/endpoint?url=https%3A%2F%2Fliuzhou-online.up.railway.app%2Fapi%2Fbadge)](https://liuzhou-online.up.railway.app/api/health)
[![常驻内存](https://img.shields.io/endpoint?url=https%3A%2F%2Fliuzhou-online.up.railway.app%2Fapi%2Fbadge%2Fmem)](https://liuzhou-online.up.railway.app/api/health)
[![在线人数](https://img.shields.io/endpoint?url=https%3A%2F%2Fliuzhou-online.up.railway.app%2Fapi%2Fbadge%2Fonline)](https://liuzhou-online.up.railway.app/api/health)

**在线地址：<https://liuzhou-online.up.railway.app>**   · 东南亚节点 · 1 副本 · Node 24 · 503 MB 容量

</div>

> **关于「连续运行」的说明**：每次向 `main` 提交，Railway 都会重新部署并重启进程，`uptime` 与徽章的「已连续运行」会一并归零。所以这个数字只代表**本次部署之后**的运行时间，不等于项目上线总时长。

| 项 | 值 |
| --- | --- |
| 部署平台 | Railway（GitHub 自动部署 `Failure-ai/liuzhou-online` / `main`） |
| 首次上线 | 2026-12-23 21:29 (UTC+8) |
| 数据存储 | `node:sqlite`，WAL 模式，库文件在持久卷 `/data` |
| 资源占用 | 空载 92 MB RSS；100 人联机时 114–131 MB（约 0.39 MB/连接） |

### ⚠️ 当前限制与已知问题（2026-12-23 记录）

**一、平台侧（Railway 免费套餐）**

| 限制 | 实测/影响 |
| --- | --- |
| **1 vCPU / 0.5 GB 内存** / 503 MB 卷 / 1 个项目最多 3 个服务（当前账号在 30 天试用期，面板显示 2 vCPU / 1 GB） | 免费套餐口径折算：**并发上限约 1100 人，稳定舒适区 800≈900 人**。内存一直很松（1200 人 303 MB，占 61%），**CPU 是唯一的墙**（Node 单进程只用一个核）；这一规模下 $5 积分约够 **6 小时** 左右 |
| 每月 **$5 使用积分**（内存 $10/GB·月、CPU $20/vCPU·月、出网 **$0.05/GB**、卷 $0.15/GB·月） | 出网才是成本大头：1200 人分散 6.07 MB/s ≈ 48.6 Mbps ≈ **$1.09/h**（$5 只够 4≈5 小时）；500 人分散 16 Mbps ≈ $0.36/h；10≈20 人日常 $2≈3/月 |
| 无出站流量 5–10 分钟后休眠，下次请求唤醒 | 有 WebSocket 玩家在线时不会休眠（新账号有 30 天不休眠）；但长期无人时首访需等冷启动（10≈20s），徽章的「连续运行」会归零 |
| 静态站免费、不限带宽、永不休眠 | 尚未启用：`dist/` + `public/` 仍由动态服务出网，约占总流量三分之一（后续再决定是否启用） |

**二、代码 / 配置侧**

- **单 IP 限制**：`TRUST_PROXY_HEADERS` 未生效时，服务端把全部玩家识别成同一个代理 IP，触发「单 IP 32 连接」上限并让登录/注册限流变成全服共用一个桶。
- **备份靠手动**：「立即异步备份」没有定时任务；备份文件和数据库同在 `/data` 卷，卷故障会一起丢，且未做异地导出。
- **联机状态假死**：原作者的代码会把 4004/4005/4001 统一当作「不再重连」，一次瞬时鉴权失败就会永久停在「联机离线」，必须刷新或重新登录才能恢复。
- **进程内经济防护是全开的**：身价/经验增量防火墙没有开关，阈值写死在 `server/SqliteStore.mjs`；调过 `globalCoinMult` 或做活动送币时要同步调阈值，否则会误伤。

**三、访问速度与网络**

- **服务器在境外**：Railway 亚洲只有新加坡（`asia-southeast1`）一个区域，国内访问属于跨境链路。从境外压测机实测：TCP 握手 0.19s、`/api/health` 首字节约 1.0s、WS 往返 450ms；国内宽带和 4G 直连通常会好一些，但体感上仍会比国内机房多出 100≈300ms 的固定延迟。
- **首屏偏重**：首次进入要拉 `dist/` 与 `public/` 下约 40 MB 的静态资源（已开启 br/gzip，入口 JS 从 410 KB 压到 101 KB，但地图数据和贴图压缩空间有限），实际首次加载在几秒到十几秒之间，取决于带宽。资源带 hash 且缓存一年，第二次进入基本走本地缓存。
- **跨境线路本身会抖**：同一时段多次测量 `/api/health` 的首字节时间在 0.8≈1.1s 之间波动，晚高峰偶尔更高；表现为进服慢一拍、移动有轻微拉扯感（服务端 10 Hz 广播，本身对延迟不敏感，但 RTT 超过 300ms 时体感明显）。
- **免费套餐会冷启动**：5≈10 分钟没有出站流量就休眠，下一位访客要等 10≈20 秒把容器唤醒，这段时间页面是白屏、联机显示「离线」。
- **已知会掉线的场景**：手机切后台/锁屏超过心跳间隔（20 秒）会断开，回前台后 1≈8 秒自动重连；跨境链路瞬断也会触发同样的重连。如果卡在「联机离线」不动，是客户端把鉴权失败当成了不再重连（见上一条），刷新或重新登录即可恢复。
- **可能的优化方向（尚未实施）**：把静态资源放到 Railway 静态站或 CF 边缘缓存，减少首屏跨境传输；在页面加载时先建立 WS 预热连接。

**四、容量实测（2026-12-24，模拟真人）**

> 追加一轮扩容复测：把 `DEFAULT_MAX_CONNECTIONS` 与单 IP 上限都改成 5200 后，**1341 人连上、1200 人稳态跑满不掉线**，RSS 303 MB，但 welcome p95 从 1.6 s 涨到 6.8 s（冲击 1400 时 18.7 s）、下行 48.6 Mbps（≈$1.09/h）。面板同期的 CPU 峰值只有 1.15 核（上限 2 核）、内存 281 MB（上限 1 GB）——**瓶颈是单进程 Node 的事件循环**，完整数据见报告。

完整报告（参数、11轮明细、根因分析、成本核算）见 **[LOADTEST-2026-12-24.md](./LOADTEST-2026-12-24.md)**。

- **成本瓶颈是出网，不是人数**：500 人分散全城时下行 2.0 MB/s（≈16 Mbps），按 $0.05/GB 折算 **$0.36/h**；500 人挤一点 1.5 MB/s（≈12 Mbps）约 $0.27/h；372 人挤一点 1.7 MB/s 约 $0.31/h。$5 额度够跑 14 小时满员，或支撑一个月 10≈20 人的日常。
- **延迟由链路决定，与人多人少无关**：到新加坡节点的 WS 往返一直是 p50 440≈460 ms、p95 540≈560 ms，500 人满载和空载几乎没差别；`/api/health` 里的 `bufferedBytes` 全程为 0，服务端没有出现排队积压。

### 📈 运行记录

**2026-12-23 上线。** 当晚第一次跑起来，当时是用 CLI 手动部署的，空载常驻内存 168 MB。随后把部署方式换成这个仓库的 `main` 分支自动构建，并给服务加了 `/api/badge` 实时徽章（页面顶部那三个「已连续运行」「常驻内存」「在线人数」就是它输出的），空载内存回落到 92 MB。当天正式确认在 Railway 免费套餐上运行，具体的平台限制和代码层已知问题记在上面一节。

**2026-12-24 压测。** 用脚本模拟了 100 个真实账号同时在线，每人按真实客户端的 11 Hz 上报坐标。第一组让 100 人分散在全城约 1.2 km 范围内跑 135 秒：100 个连接全部握手成功、没有一次掉线，下行带宽 0.73 Mbps，内存峰值 114 MB。第二组把 100 人全部塞在同一个点，这是 AOI 广播的最坏情况，跑 98 秒后依然 100/100 成功，下行升到约 7 Mbps，内存峰值 131 MB。两次压测期间 `/api/health` 的响应时间和空载时基本一致，这个 100 人规模下 1 vCPU 还有明显余量；按内存占用换算，平均每个在线玩家约 0.39 MB。

**2026-12-24 持续压测（模拟真人）。** 按 1 / 5 / 10 分钟三档、随机散步与同点聚集两种走位共 6 轮，每轮 372 人，其中 5 分钟和 10 分钟两组带「372→80→202→372」的人数波动；行为不止移动，还包括聊天、互动、表情、喇叭、存档和竞速。满员时下行 0.97 MB/s（聚集）到 1.1 MB/s（散步），10 分钟聚集那轮总出网 1.0 GB、内存峰值 279 MB，372 个连接全程没有掉线。最后加跑两轮 500 人做上限验证：500/500 握手成功、RSS 274 MB，第 501 个被拒。

**日常规模（10≈20 人）。** 这更接近这个项目真实的使用场景：常驻内存算 0.1 GB、CPU 按空转的零点几个核、再加上 20 人同时在线的出网流量，一个月的用量大约落在 **$2≈3**，完全被免费额度里的 $5 覆盖，不需要绑卡也不需要升级套餐。这个量级下真正的瓶颈不会出现——内存用掉不到 500 MB 上限的三分之一，1 vCPU 也远没跑满。

---
- ~你肯定不会看这么仔细的^_^,简单说就是流量不够用~
---

# =以下为原作者的项目介绍=

---



<div align="center">

# 🌃 网上柳州 · LIUZHOU ONLINE

**3D 实景城市开放世界多人联机游戏 · 完整前后端源码（MIT 开源）**

*7.4 km × 6.0 km 柳州城中半岛与百里柳江实测地图 · 20,000+ 注册玩家实机验证 · 仅 2 个运行时依赖*

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-24%2B-339933.svg)](https://nodejs.org/)
[![Three.js](https://img.shields.io/badge/Three.js-0.174-black.svg)](https://threejs.org/)
[![SQLite](https://img.shields.io/badge/Database-node%3Asqlite%20(Zero%20External%20DB)-003B57.svg)](https://nodejs.org/api/sqlite.html)

<img src="docs/screenshots/ae86-snow-bridge.jpg" alt="柳州Online AE86 雪夜文惠桥实机画面" width="92%" />

</div>

---

## 💬 写在开源之前

大家好，我是 **阿雄（阿雄爱折腾）**，一名在广西柳州做本地新媒体代运营的普通从业者，并非传统游戏公司出身。

过去这段时间，我靠 AI 协同开发，把家乡柳州的城中半岛、百里柳江、跨江大桥、街头烟火气搬进了浏览器里的 3D 开放世界——没想到上线后陆续迎来了 **20,000+ 名真实玩家注册体验**。

随着人数越来越多，服务器运维、修 Bug、版本迭代，一个人实在扛不住了。在过完圣诞节后，官方体验服将正式停服；为了让这份大家一起逛过的柳州继续活下去，我决定将 **`《柳州Online》` 全部前后端源码以 MIT 协议完整开源**。

无论你是想：
- 直接在本地或自己的云服务器部署开服，接着做更新；
- 替换地图与地标数据，**改造成你自己的家乡城市 Online**；
- 还是学习 **AI 辅助构建 50 万+ 行超大型 Three.js + WebSocket 多人联机工程** 的架构与规范（仓库内完整保留了 [`AGENT.md`](AGENT.md) 与 [`LAYOUT.md`](LAYOUT.md) 开发圣经）——

全都欢迎免费拿去用！如果这个项目给了你一点灵感，点一颗 **Star ⭐** 就是对我最大的支持。

---

## 📸 实机画面一览

| ❄️ 雪夜文惠桥 · AE86 翻灯漂移 | 🐋 柳江上空 · 极光烟花与灵鲸巡游 | 🛥️ 百里柳江 · 多人游艇派对 |
| :---: | :---: | :---: |
| ![AE86 雪夜文惠桥](docs/screenshots/ae86-snow-bridge.jpg) | ![极光烟花灵鲸](docs/screenshots/spirit-whale-fireworks.jpg) | ![柳江游艇派对](docs/screenshots/liujiang-yacht-party.jpg) |

---

## ✨ 核心亮点与硬核规模

- **真实城市尺度的 3D 实景地图（`7.4 km × 6.0 km`）**
  - 收录 **17,502 栋** 实测 3D 建筑轮廓、**751 处** 城市功能区（447 座住宅小区 + 76 所学校）、**9 座跨江大桥**（文惠桥双红拱、柳江大桥、文昌大桥、红光大桥、柳江铁桥等）。
  - 手工精雕柳州标志性地标与校园：风情港、地王大厦、五星街、窑埠古镇、东门城楼、马鞍山/鱼峰山、柳州文庙、柳州工业博物馆、华润万象城、30m 柳宗元雕像、青云路早市以及 **29 所实景可进校园**。
- **54 万+ 行纯代码程序化 3D 美术（0 外部 `.glb` 模型依赖）**
  - 全仓库 **755 个 JS/MJS 模块、548,000+ 行源码**，采用纯代码程序化几何合批（`mergeWithVertexColors`）+ 自定义 `fwidth` 日式三渲二赛璐璐着色器 + 建筑师白膜双模式，兼顾端游质感与手机/集显高帧率。
- **19 款中国左舵精雕载具 + 陆海空多维玩法**
  - 包含 **AE86（可翻灯）**、五菱宏光 MINIEV 紫荆花版、五菱之光谷埠夜宵车、五菱荣光花铺车、宝骏 E100/悦也、九号潮改电驴、6 款摩托、RX-7 FD3S、Skyline GT-R R34、Countach LP 400、N Vision 74 等，全套漂移物理与胎烟系统。
  - 支持 **百里柳江游艇出海与派对**、**龙城高架云轨环线乘坐**、**全室内第一人称 18 层江景公寓**、**江边钓鱼与水族馆**、**街机/酒馆/泳池社交**、**无人机航拍**、**动态昼夜 + 雨雪极光烟花导演系统**。
- **极简架构 · 仅 2 个运行时依赖 · 零外部数据库**
  - 前端原生 ES Modules + `three`；后端纯 Node.js 原生 HTTP/WebSocket（`ws`）+ 内置 `node:sqlite` + AOI 空间网格分片同步，**无需安装 MySQL / Redis / Nginx**，一台普通轻量云服务器即可支撑 50–100 人同服联机。

---

## 🚀 30 秒本地启动（Quick Start）

### 环境要求
- **Node.js 24+**（使用内置 `node:sqlite`；建议使用最新 Node 24 LTS）
- 现代桌面或移动端浏览器（支持 WebGL 2）

### 一键运行

```bash
# 1. 克隆仓库
git clone https://github.com/tiancaixiexiong1997/liuzhou-online.git
cd liuzhou-online

# 2. 安装依赖（仅 three / ws + 开发工具）
npm ci

# 3. 启动本地开发与多人联机服务
npm run dev
```

启动成功后，浏览器打开：

- **标准完整体验（含登录/注册/云存档）**：`http://127.0.0.1:4200/`
- **免登录直入城内试玩**：`http://127.0.0.1:4200/?autostart=1&quality=balanced`
- **导演拍片模式 + 全车解锁 + F2 自由航拍**：`http://127.0.0.1:4200/?autostart=1&director=1&unlockall=1`

> 💡 **提示**：若不想在项目内留下测试数据库，可用临时目录启动：
> ```bash
> DATA_DIR="$(mktemp -d)" npm run dev
> ```
> 默认首次运行会自动在 `server/data/` 下创建干净的本地 SQLite 数据库，不含任何线上玩家数据。

---

## 🎮 核心操作快捷键

| 按键 | 功能说明 |
| :--- | :--- |
| `W / A / S / D` | 步行 / 骑行 / 驾驶移动 |
| `Shift` / `Space` | 奔跑 / 氮气加速 · 跳跃 / 手刹漂移 |
| `F` | 全场景交互（进出公寓与校园教学楼、乘云轨、与街头 NPC 对话、游艇/道具互动） |
| `E` / `U` | 上下车 / 打开 3D 车库召唤与切换 19 款载具 |
| `L` / `X` / `Q` | 开关车灯（含 AE86 翻灯）/ 双闪 / 鸣笛 |
| `M` | 打开全城探索地图（搜索地标、大桥、名校、云轨站与快传） |
| `V` | 切换第一人称 / 第三人称视角（室内自动锁定第一人称） |
| `B` / `I` / `K` | 打开生活中心（柳州手记/房产/游艇/萌宠）/ 好友面板 / 排行榜 |
| `P` / `Tab` | 无人机自由航拍与拍照 / 表情动作轮盘 |
| `R` / `Esc` | 位置安全脱困 / 暂停与关闭弹窗 |

---

## 🗂️ 项目目录概览

```text
liuzhou-online/
├── index.html              # 主入口页
├── server.mjs              # 主服务入口（静态资源 + API + WebSocket 联机）
├── server/                 # 多人联机核心（AOI 网格、SQLite 持久化、认证、烟花/钓鱼/游艇/审核/后台）
├── src/
│   ├── main.js             # 客户端主循环与子系统编排
│   ├── engine/             # 渲染管线、三渲二赛璐璐材质、动态昼夜天穹、雾效与光照
│   ├── map/                # 7.4km×6.0km 地形、柳江水系、路网、9 座大桥、精雕地标与 29 所校园
│   ├── player/             # 角色控制、19 款纯代码载具、物理碰撞、车库棚拍与漂移胎烟
│   ├── game/               # 房产公寓、游艇水运、高架云轨、钓鱼水族馆、街机/酒馆/泳池与小游戏
│   ├── npc/                # 街坊 NPC 流式对象池、日夜作息与雨天撑伞
│   ├── net/                # 客户端多人同步与远端角色插值插帧
│   ├── ui/                 # 统一二次元轻潮 HUD、大地图、车库、生活中心与交互弹窗
│   └── admin/              # 世界导演台与运维管理后台（可实时调雪/极光/烟花/天气）
├── public/                 # 实测地理 JSON、音频、贴图与片头航拍视频
├── scripts/                # 生产打包、地理数据清洗/补全、碰撞与实机自动化验收脚本
├── deploy/                 # systemd、Caddy 反代、热发布脚本与环境变量模板
├── docs/                   # 玩法说明、UI 设计规范与实机截图
├── AGENT.md                # 完整 AI 协同开发架构规范与工程铁律
└── LAYOUT.md               # 全城实景地标与坐标索引手册
```

更多深度技术细节请直接阅读：
- 📘 **工程架构与 AI 协同开发铁律**：[`AGENT.md`](AGENT.md)
- 🗺️ **全城地标坐标与空间布局表**：[`LAYOUT.md`](LAYOUT.md)
- 🌿 **城市生活与玩法动线设计**：[`docs/CITY_LIFE.md`](docs/CITY_LIFE.md)
- 🎨 **统一 UI 设计语言与 Token 规范**：[`docs/UI_DESIGN_SPEC.md`](docs/UI_DESIGN_SPEC.md)
- 🚢 **生产环境部署与运维指南**：[`deploy/README.md`](deploy/README.md)

---

## 🛠️ 改造成「你自己的城市 Online」

这套引擎的地图底座与玩法系统已经高度模块化，你可以按以下步骤把它变成任何一座城市：

1. **替换地理底座**：参考 `public/data/geometry.json` 结构，使用 `scripts/backfill-gaode-buildings.mjs` 与 `scripts/extract-urban-districts.mjs` 导入你所在城市的 OSM / 高德建筑、水系与路网数据。
2. **调整地图边界与出生点**：在 `src/map/MapBounds.js` 中修改城市坐标范围与核心坐标原点。
3. **定制城市地标与大桥**：参照 `src/map/landmarks/` 与 `src/map/bridges/` 的纯代码建模模式（借助 AI + [`AGENT.md`](AGENT.md) 中的开发铁律），逐座雕琢你家乡的地标建筑与地名路牌。
4. **本地验收**：运行 `npm run verify:collision`、`npm run verify:roads` 或 `npm test` 自动化验证碰撞与运行状态。

---

## ☁️ 生产环境构建与部署

```bash
# 1. 构建生产压缩产物（esbuild + Brotli / Gzip 预压缩）
npm run build

# 2. 复制环境变量模板并填写自己的管理员密码与域名（deploy/.secrets/ 已列入 .gitignore）
mkdir -p deploy/.secrets
cp deploy/server.env.example deploy/.secrets/server.env
```

仓库内已附带完整的 **Caddy HTTPS 反代配置**（`deploy/Caddyfile`）、**systemd 守护服务**（`deploy/liuzhou-online.service`）、**零停机发布脚本**（`deploy/deploy.sh`）以及 **SQLite 自动备份脚本**（`deploy/backup-db.sh`），详情参见 [`deploy/README.md`](deploy/README.md)。

> 如果你需要为大体积音视频配置独立对象存储/CDN，构建时可传入：
> ```bash
> node scripts/build-prod.mjs --media-base=https://cdn.your-domain.com
> ```

---

## 📄 开源协议与致谢

本项目采用 **[MIT License](LICENSE)** 开源——你可以自由使用、修改、学习、二次开发甚至商用，只需保留原始版权声明。

- **作者**：阿雄爱折腾（谢雄 / [@tiancaixiexiong1997](https://github.com/tiancaixiexiong1997)）
- **特别鸣谢**：每一位进入过《柳州Online》、在文惠桥漂移、在柳江边放烟花、给我提过建议的 20,000+ 位玩家！

如果这个开源项目帮到了你，欢迎 **Star ⭐ / Fork 🍴 / 提交 PR**，一起把更多城市的烟火气装进 3D 开放世界里！
