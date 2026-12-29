<div align="center">

## 🚀 我在 Railway / Altare 上的部署(0成本-测试中)

**Railway**

[![在线体验](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-%E7%82%B9%E6%88%91%E8%BF%9B%E6%9C%8D-6b46c1?logo=railway&logoColor=white)](https://liuzhou-online.up.railway.app)
[![已连续运行](https://img.shields.io/endpoint?url=https%3A%2F%2Fliuzhou-online.up.railway.app%2Fapi%2Fbadge)](https://liuzhou-online.up.railway.app/api/health)
[![占用内存](https://img.shields.io/endpoint?url=https%3A%2F%2Fliuzhou-online.up.railway.app%2Fapi%2Fbadge%2Fmem)](https://liuzhou-online.up.railway.app/api/health)
[![在线人数](https://img.shields.io/endpoint?url=https%3A%2F%2Fliuzhou-online.up.railway.app%2Fapi%2Fbadge%2Fonline)](https://liuzhou-online.up.railway.app/api/health)

**Altare**

[![在线体验](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-%E7%82%B9%E6%88%91%E8%BF%9B%E6%9C%8D-059669)](https://liuzhou-online.go.altare.global)
[![已连续运行](https://img.shields.io/endpoint?url=https%3A%2F%2Fliuzhou-online.go.altare.global%2Fapi%2Fbadge)](https://liuzhou-online.go.altare.global/api/health)
[![占用内存](https://img.shields.io/endpoint?url=https%3A%2F%2Fliuzhou-online.go.altare.global%2Fapi%2Fbadge%2Fmem)](https://liuzhou-online.go.altare.global/api/health)
[![在线人数](https://img.shields.io/endpoint?url=https%3A%2F%2Fliuzhou-online.go.altare.global%2Fapi%2Fbadge%2Fonline)](https://liuzhou-online.go.altare.global/api/health)

**在线地址：<https://liuzhou-online.up.railway.app>** · 东南亚节点 · Node 24 · 0.5 G 容量

**在线地址：<https://liuzhou-online.go.altare.global>** (已接入AI聊天) · 新加坡节点 · Node 24 · 15 G 容量

</div>

> **关于「连续运行」的说明**：每次向 `test` 提交，平台都会重新部署并重启进程，`uptime` 与徽章的「已连续运行」会一并归零。所以这个数字只代表**本次部署之后**的运行时间，不等于项目上线总时长。

| 项 | Railway | Altare |
| --- | --- | --- |
| 部署平台 | Railway（GitHub 自动部署 `Failure-ai/liuzhou-online`） | Altare（同一仓库、同一分支部署） |
| 首次上线 | 2026-12-23 | 2026-12-26 |
| 数据存储 | `node:sqlite`，WAL 模式，库文件在持久卷 `/data` | 同左，库文件在持久卷 `/home/container/data` |
| 资源占用 | 空载 92 MB RSS；100 人联机时 114–131 MB（约 0.39 MB/连接） | 空载约 188 MB；500 人联机时 362 MB（约 0.35 MB/连接） |

⚠️**免费平台不保证数据留得住**：玩家数据、存档、后台「一键备份」都在同一个持久卷上（备份写进 `$DATA_DIR/backups`），所以卷一旦被回收，连备份一起消失——删服务、额度到期欠费、平台清理闲置项目都会走到这一步，两家的条款都没有「长期保存」的承诺。数据无价，建议异地留档：定期把 `liuzhou.db` 拉到自己的电脑、对象存储或私有仓库，换平台前先做一次完整备份并确认能恢复再动手。

**访问速度与网络**

- **服务器在境外**：Railway 亚洲只有新加坡（`asia-southeast1`）一个区域，国内访问属于跨境链路；Altare 同样是境外入口。从境外压测机实测：TCP 握手 0.19s、`/api/health` 首字节约 1.0s、WS 往返 450ms；国内宽带和 4G 直连通常会好一些，但体感上仍会比国内机房多出 100≈300ms 的固定延迟。
- **首屏偏重**：首次进入要拉 `dist/` 与 `public/` 下约 40 MB 的静态资源（已开启 br/gzip，入口 JS 从 410 KB 压到 101 KB，但地图数据和贴图压缩空间有限），实际首次加载在几秒到十几秒之间，取决于带宽。资源带 hash 且缓存一年，第二次进入基本走本地缓存。
- **跨境线路本身会抖**：同一时段多次测量 `/api/health` 的首字节时间在 0.8≈1.1s 之间波动，晚高峰偶尔更高；表现为进服慢一拍、移动有轻微拉扯感（服务端 10 Hz 广播，本身对延迟不敏感，但 RTT 超过 300ms 时体感明显）。
- **免费套餐会冷启动**：5≈10 分钟没有出站流量就休眠，下一位访客要等 10≈20 秒把容器唤醒，这段时间页面是白屏、联机显示「离线」。两个平台都是这个规则。
- **已知会掉线的场景**：手机切后台/锁屏超过心跳间隔（20 秒）会断开，回前台后 1≈8 秒自动重连；跨境链路瞬断也会触发同样的重连。如果卡在「联机离线」不动，是客户端把鉴权失败当成了不再重连（见上一条），刷新或重新登录即可恢复。
- **可能的优化方向（尚未实施）**：把静态资源放到 Railway 静态站或 CF 边缘缓存，减少首屏跨境传输；在页面加载时先建立 WS 预热连接。

# 分支（test）改了什么

在原版《网上柳州》基础上继续加内容，主要改了这些：

- 地图往东扩到古亭山、往南扩到阳和，范围变成 X[-3200..11600] / Z[-4000..6000]，现在全城约 4 万栋楼、3095 条路。
- 加了鼓山公园、静兰梦田湾露营地、静兰大桥、阳和立交、三门江隧道这些新地标，都能传送过去。
- 补了柳江东北段、阳和和静兰那边的路，修了些断路、穿模和乱穿山体的路；空的地方也补了房子。
- 默认画质改成均衡；重新烘了全城 2D 底图；启动页不要视频了，改用静态封面。

## 另外说一句：继续制作和扩增的难度比较高，特别是地图和 3D 渲染部分(我配置差)；新扩出来的区域没有仔细优化，凑合看吧。还有，我这台电脑配置比较低，很多细节**很难测试**到位，以后可能不太会再改或更新代码了，就先做到这一步了。
