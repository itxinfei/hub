# 心飞项目导航（hub）

心飞系列项目的导航站点，纯静态页面，按名称、技术栈和业务方向检索心飞各项目与在线演示入口。

<p align="center">
  <b>GitHub Pages</b>　
  <a href="https://itxinfei.github.io/hub/"><b>🌐 官网</b></a> ·
  <a href="https://itxinfei.github.io/hub/sites.html"><b>📋 站点清单</b></a>
</p>

<p align="center">
  <b>Cloudflare</b>　
  <a href="https://itxinfei-hub.pages.dev/"><b>🌐 官网</b></a> ·
  <a href="https://itxinfei-hub.pages.dev/sites.html"><b>📋 站点清单</b></a>
</p>

## 功能

- 项目卡片：名称、技术栈、业务方向、仓库与在线演示入口
- 检索与筛选：按名称或技术栈搜索，按维护状态分类
- 站点清单：`sites.html` 汇总各项目官网与演示地址

## 目录结构

```
index.html          导航主页
sites.html          官网与演示地址清单
demo-gate/          演示站访问码门禁脚本
archive/            已归档项目的静态页
docs/               图片等静态资源
_headers            Cloudflare Pages 响应头配置
qrcode.js           二维码生成
```

## 本地预览

```
python -m http.server 8080
```

浏览器打开 <http://localhost:8080/>。

## 部署

页面由 Cloudflare Pages 与 GitHub Pages 双线发布，推送 `master` 即触发构建，无需后端服务。

## 相关仓库

- 品牌站根入口：<https://github.com/itxinfei/itxinfei.github.io>
- 官网源工程：<https://github.com/itxinfei/astro-sites>

## 联系

技术问题、bug 反馈、合作与闭源商用授权，都可以直接找我：

- 邮箱：[itxinfei@gmail.com](mailto:itxinfei@gmail.com)
- QQ：747011882 · QQ 群：[661543188](https://qm.qq.com/cgi-bin/qm/qr?k=gNgch-wCkfUu-QbI7DZSudrax2BN7vY0)
- 微信公众号：心飞为你飞 · 扫码关注
  <img src="docs/心飞为你飞.jpg" alt="心飞为你飞 公众号二维码" width="160">
- Gitee：[gitee.com/itxinfei](https://gitee.com/itxinfei) · GitHub：[github.com/itxinfei](https://github.com/itxinfei)

## 许可

Apache License 2.0，详见 [LICENSE](LICENSE)。
