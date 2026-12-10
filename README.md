# NextChat · 纯前端轻量版

这是 [NextChat](https://github.com/ChatGPTNextWeb/NextChat) 的**纯前端**精简分支。整个应用会被编译成静态文件（`out/`），所有模型请求都由浏览器**直接**发往各家 API。没有 Node 服务端、没有 API 代理、也没有服务端密钥。

## 这个分支是什么

- `next build` 使用 `output: "export"`，产物是 `out/` 静态站点
- 浏览器直连模型 API（BYOK，自备 Key）
- 聊天记录、设置、Masks 全部保存在浏览器 IndexedDB / localStorage
- 不需要后端代码，不需要 `/api` 代理，也不需要服务端环境变量

## 保留功能

- 流式聊天，停止 / 重新生成 / 编辑 / 复制 / 删除消息
- 会话列表（新建、重命名、删除、拖拽排序）
- Masks 与提示词库
- Markdown、代码高亮、KaTeX、Mermaid
- 视觉模型与图片上传（浏览器内压缩；内置 Service Worker 也可把图片 Blob 存进 CacheStorage）
- DALL·E 参数（尺寸 / 质量 / 风格）
- 多 Provider 直连：OpenAI、Azure、Anthropic、Google Gemini、DeepSeek、Moonshot、SiliconFlow、302.AI、ChatGLM、xAI、阿里、字节、百度、腾讯、讯飞
- 本地数据导出 / 导入
- PWA manifest 与 Service Worker

## 已移除功能

依赖服务端或非核心的模块已删除：

- 服务端 API 代理（`/api/*`）、服务端环境变量配置、访问码校验
- MCP（需要 Node 子进程）
- 插件系统
- Realtime 语音通话
- TTS / 朗读 / 声纹
- Stability（SD）绘图
- Artifacts 分享与 HTML 预览
- 云同步（WebDAV / Upstash）
- 聊天图片导出（PNG）
- 更新检查 / 额度查询
- 广告、推广链接与 NextChat AI 相关的内容
- Tauri 桌面壳、GitHub CI 等非必要配置

## 快速开始

需要 Node.js 18+ 和 Yarn 1.22。

```bash
yarn install
yarn dev          # 本地开发：http://localhost:3000
```

构建静态站点：

```bash
yarn build        # 输出到 ./out
yarn serve        # 本地预览 ./out（http://localhost:3000）
```

## 部署

仅保留 Docker 和 Vercel 两种部署方式。

### Docker

```bash
docker build -t nextchat .
docker run -d -p 3000:80 --name nextchat nextchat
```

或者使用 docker compose：

```bash
docker compose up -d --build
```

镜像使用多阶段构建：Node 阶段执行 `yarn build`，最终由 nginx 提供 `out/` 静态文件。

### Vercel

1. 在 Vercel 导入本仓库。
2. Framework Preset 选择 **Other**（或保持自动识别）。
3. Build Command 填 `yarn build`，Output Directory 填 `out`。
4. 部署即可。

仓库中的 `vercel.json` 已经写好了上述配置，通常直接导入即可。

## 配置

打开 **设置 → API Key / Endpoint**，填写对应 Provider 的 Key；也可以自定义 Base URL（用于代理或 OpenAI 兼容网关）。

注意：

- Key 只保存在浏览器里。这是纯前端 BYOK 形态的固有限制——能访问该浏览器配置的人就能读到 Key。
- 浏览器直连受各家 API 的 CORS 策略影响。OpenAI、Anthropic（应用会发送 `anthropic-dangerous-direct-browser-access: true`）、Gemini 以及多数 OpenAI 兼容服务通常可以直连；百度、腾讯、讯飞可能被 CORS 拦截，此时请把它们 Base URL 指向你自己开启 CORS 的网关。
- 如果某个 Provider 禁止浏览器直连，唯一办法是自建一个小代理；本分支刻意不内置代理。

## 开发说明

- `app/config/build.ts` 固定 `buildMode: "export"`、`isApp: true`，各 Provider 客户端据此直接请求官方地址。
- `app/store/access.ts` 带有迁移逻辑，会把历史遗留的 `/api/*` 地址重置为官方直连地址。
- `app/api`、`app/config/server.ts`、MCP、插件、TTS、Realtime、SD、Artifacts、导出器、云同步均已删除。

## 许可证

MIT。基于 [NextChat](https://github.com/ChatGPTNextWeb/NextChat)（作者 ChatGPTNextWeb）。
