# 心飞系列官网与演示站点任务认领

> 更新时间：2026-12-03 18:51（UTC+8）　认领人示例：xfdj / xfcj
> 规则：先 curl 测线上，200 且标题为 demo title 才是真入口（含「演示环境 · 心飞软件」水印才完整）；别人做完的项目直接补文档不重建。

## 已完成（14 项目 30 端 60 URL，东西都建好了，hub 已收录）

| 项目 | 已建端 | CF 路径特征 | 备注 |
|---|---|---|---|
| xfwl | 4 端（admin / customer / courier / driver） | 带前缀 `/xfwl/demo/` | 双平台一致 |
| xfwms | 1 端（admin） | 带前缀 `/xfwms/demo/` | PDA 端待建 |
| xfhj | 2 端（admin + softphone） | 带前缀 `/xfhj/demo/` | |
| xfdj | 4 端（admin / user / therapist / merchant） | 无前缀 `/demo/` | |
| xfcj | 1 端（desktop） | 无前缀 `/demo/` | 无前端工程例外 |
| xfjr | 2 端（admin + h5） | 无前缀 `/demo/` | |
| xfjy | 2 端（admin + app） | 无前缀 `/demo/` | |
| xfjk | 2 端（admin + app） | 无前缀 `/demo/` | |
| xfyl | 2 端（admin + family） | 无前缀 `/demo/` | |
| xfqx | 1 端（admin） | 无前缀 `/demo/` | |
| xfim | 3 端（admin / app / desktop） | 无前缀 `/demo/` | |
| xfwm | 3 端（admin / app / miniapp） | 无前缀 `/demo/` | |
| xfjz | 3 端（admin / user / staff） | 无前缀 `/demo/` | CF 无 `_redirects`，demo 入口不带项目前缀 |
| itxinfei-cloud | 1 端（admin） | 带前缀 `/itxinfei-cloud/demo/` | 双平台一致，前端产物已并入仓库 docs |

## 待建（2 项目 7 端）

| 项目 | 待建端 | 认领人 | 前端工程（实测） |
|---|---|---|---|
| xfcy | admin / cashier / manager / miniapp（4 端） | 待认领 | `xfcy-ui/next/apps` 四端（operator / manager / cashier / microapp） |
| xftt | admin / app / wemedia（3 端） | 待认领 | `xftt-portal` 三端 + `xftt-web` 三端 |

## 待建（1 端，xfwms PDA）

| 项目 | 待建端 | 认领人 |
|---|---|---|
| xfwms | `demo/app/pda`（PDA 端） | 待认领 |

## CF 地址注意（已实测）

- 心飞到家、心飞抽奖、心飞金融、心飞交友、心飞健康、心飞养老、心飞通用权限、心飞 IM、心飞外卖：CF 演示不带项目前缀（`/demo/admin/`），带前缀会回落官网首页。
- xfwl、xfwms、xfhj：CF 演示带项目前缀（`/xfwl/demo/admin/` 等）。
- 官网 URL 在 CF 上全部带项目前缀（`/xfwl/`、`/xfwm/` 等）。
