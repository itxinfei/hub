# 心飞系列官网与演示站点任务认领

> 更新时间：2026-12-05（UTC+8）　口径：以各仓库 `docs/demo/` 实际目录 + `sites.html` 收录为准
> 规则：先 curl 测线上，200 且标题为 demo title 才是真入口（含「演示环境 · 心飞软件」水印才完整）；别人做完的项目直接补文档不重建。
>
> **2026-12-10 注：本表为历史台账。taotao-parent / pinyougou-parent（末行 5 端）已决定重构改名并从 sites.html、hub 首页在维护区与公众号规则下线，现行演示口径为 14 个项目 / 39 入口；下表其余行的历史完成事实保留，现行入口以 `sites.html` 为准。**
>
> **2026-12-10 第二批清理：电商类 7 个（taotao-parent、pinyougou-parent、gmall、changgou-parent、e3-parent、qingcheng、leyou-parent）与尚硅谷类 5 个（yygh-parent、shangrongbao、atcrowdfunding、guli_parent、meinian_parent）共 12 个仓库，本地目录与 GitHub 私有仓均已删除（GitHub 52→40、本地 52→40）；hub 首页 ARCHIVE 与 `hub/archive/` 同步移除其中 10 个归档项（taotao/pinyougou 本不在 ARCHIVE），归档区 28→18。**

## 已完成（18 项目 44 端，hub 已收录）

| 项目 | 已建端 | CF 路径特征 | 备注 |
|---|---|---|---|
| xfwl | 4 端（admin / customer / courier / driver） | 带前缀 `/xfwl/demo/` | 双平台一致 |
| xfwms | 2 端（admin / pda） | 带前缀 `/xfwms/demo/` | PDA 端已补 |
| xfwm | 4 端（admin / app / miniapp / rider） | 无前缀 `/demo/` | |
| xfcy | 4 端（admin / cashier / manager / miniapp） | 无前缀 `/demo/` | 2026-12-05 核实已建 |
| xfjz | 3 端（admin / user / staff） | 无前缀 `/demo/` | CF 无 `_redirects`，demo 入口不带项目前缀 |
| xfdj | 4 端（admin / user / therapist / merchant） | 无前缀 `/demo/` | |
| xfjr | 2 端（admin / h5） | 无前缀 `/demo/` | |
| xfjk | 2 端（admin / app） | 无前缀 `/demo/` | |
| xfyl | 2 端（admin / family） | 无前缀 `/demo/` | |
| xfjy | 2 端（admin / app） | 无前缀 `/demo/` | |
| xftt | 3 端（admin / app / wemedia） | 无前缀 `/demo/` | 2026-12-05 核实已建 |
| xfim | 3 端（admin / app / desktop） | 无前缀 `/demo/` | |
| xfhj | 1 端（admin，含软电话） | 带前缀 `/xfhj/demo/` | |
| xfqx | 1 端（admin） | 无前缀 `/demo/` | |
| xfcj | 1 端（desktop） | 无前缀 `/demo/` | 无前端工程例外 |
| xfmd | 1 端（desktop） | 无前缀 `/demo/` | |
| itxinfei-cloud | 1 端（admin） | 带前缀 `/itxinfei-cloud/demo/` | 双平台一致，前端产物已并入仓库 docs |
| ~~taotao-parent / pinyougou-parent~~ | ~~5 端（taotao 2 / pinyougou 3）~~ | 无前缀 `/demo/` | **2026-12-10 已废弃下线，待重构改名，历史记录** |

## 待建

无。

## CF 地址注意（已实测）

- 心飞到家、心飞抽奖、心飞金融、心飞交友、心飞健康、心飞养老、心飞权限、心飞 IM、心飞外卖、心飞餐饮、心飞头条：CF 演示不带项目前缀（`/demo/admin/`），带前缀会回落官网首页。
- xfwl、xfwms、xfhj、itxinfei-cloud：CF 演示带项目前缀（`/xfwl/demo/admin/` 等）。
- 官网 URL 在 CF 上全部带项目前缀（`/xfwl/`、`/xfwm/` 等）。