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

## 环境变量

和原版 NextChat 一样，支持用环境变量配置 API Key、接口地址、访问密码和默认模型：

| 变量 | 说明 | 示例 |
| --- | --- | --- |
| `OPENAI_API_KEY` | OpenAI 兼容接口的 Key | `sk-xxxx` |
| `OPENAI_BASE_URL` / `BASE_URL` | 接口地址 | `http://your-api:46821` |
| `CODE` | 网页访问密码（多个用逗号分隔时取第一个） | `your-password` |
| `DEFAULT_MODEL` | 默认模型 | `cn:deepseek-v4.1-flash` |

Docker 容器启动时会读取这些变量，生成 `/config.json` 运行时配置，因此**修改配置不需要重新构建镜像**。镜像本身不包含 Key 和密码。

> 注意：这是纯前端应用，浏览器仍然需要拿到配置才能直接请求 API。也就是说，能打开网页的人仍然可以从页面 JS / `config.json` 中拿到 Key。网页密码只是前端访问遮罩，不是服务端鉴权。如果需要 Key 完全不暴露给浏览器，必须加服务端代理。

## 部署

仅保留 Docker 和 Vercel 两种部署方式。

### Docker

```bash
docker build -t nextchat .
docker run -d -p 3000:80 --name nextchat \
  -e OPENAI_API_KEY=sk-xxxx \
  -e OPENAI_BASE_URL=http://your-api:46821 \
  -e CODE=your-password \
  -e DEFAULT_MODEL=cn:deepseek-v4.1-flash \
  nextchat
```

或者使用 docker compose：

```yaml
services:
  nextchat:
    image: ghcr.io/ikun5200/nextchat:latest
    ports:
      - "31234:80"
    environment:
      OPENAI_API_KEY: sk-xxxx
      OPENAI_BASE_URL: http://your-api:46821
      CODE: "your-password"
      DEFAULT_MODEL: cn:deepseek-v4.1-flash
    restart: unless-stopped
```

```bash
docker compose up -d
```

镜像使用多阶段构建：Node 阶段执行 `yarn build`，最终由 nginx 提供 `out/` 静态文件；启动脚本把环境变量写入 `config.json`。

### Vercel

1. 在 Vercel 导入本仓库。
2. Framework Preset 选择 **Other**。
3. Build Command 填 `yarn build`，Output Directory 填 `out`。
4. 在 Vercel 项目的 Environment Variables 里配置上面的 `OPENAI_API_KEY`、`OPENAI_BASE_URL`、`CODE`、`DEFAULT_MODEL`。
5. 部署即可。

Vercel 是构建时读取这些变量并写入静态产物；修改后需要重新部署。仓库中的 `vercel.json` 已经写好了构建配置。

## 配置

除了环境变量，也可以在网页 **设置 → API Key / Endpoint** 里修改当前浏览器的配置。浏览器里保存的设置优先级高于环境变量默认值。

## 开发说明

- `app/config/build.ts` 固定 `buildMode: "export"`、`isApp: true`，各 Provider 客户端据此直接请求官方地址。
- `app/store/access.ts` 带有迁移逻辑，会把历史遗留的 `/api/*` 地址重置为官方直连地址。
- `app/api`、`app/config/server.ts`、MCP、插件、TTS、Realtime、SD、Artifacts、导出器、云同步均已删除。

## 许可证

MIT。基于 [NextChat](https://github.com/ChatGPTNextWeb/NextChat)（作者 ChatGPTNextWeb）。
