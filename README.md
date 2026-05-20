# 🔗 URL Checker

> URL 验证与解析工具 — URL 结构解析 · 批量检查 · 编码解码 · 查询参数解析

## ✨ 功能

| 模块 | 功能 |
|---|---|
| ✅ **URL 验证与解析** | 解析 URL 各组件（协议、主机、端口、路径、查询参数、Hash），即时语法验证 |
| 📋 **批量检查** | 每行一个 URL，一键批量验证，统计有效/无效 |
| 🔒 **编码/解码** | URL 编码/解码，支持 `encodeURI` 和 `encodeURIComponent` |
| 🔍 **查询参数解析** | 解析 URL 查询字符串为表格，显示参数名、值、编码值 |
| 🛡 **安全检查** | 检测 HTTPS、IP 地址直连、路径深度等安全性指标 |

## 🛠 技术栈

- 纯 HTML5 + CSS3 + JavaScript
- 浏览器原生 `URL` API / `URLSearchParams`
- 零外部依赖

## 🚀 部署

支持 Vercel / Netlify / Cloudflare Pages 等静态托管平台。

```bash
npx vercel --prod
```

## 🔒 隐私

所有处理在浏览器端完成。

## 📄 许可

MIT
