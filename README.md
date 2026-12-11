# NextChat · 轻后端版

这是 [NextChat](https://github.com/ChatGPTNextWeb/NextChat) 的轻量分支，保留完整聊天前端，同时增加一个很小的 Next.js 服务端：

- **API URL 与 Key 只存在于服务端环境变量**，不会出现在浏览器 JS、`config.json` 或接口响应里。
- 浏览器只访问同源的 `/api/openai` 代理，由服务端注入 `Authorization` 并转发流式响应。
- 登录密码由环境变量设置，使用 HMAC 签名的 HttpOnly 会话 Cookie，有效期 7 天。
- 模型列表不再内置，启动后由服务端向上游 `/v1/models` 拉取，前端只展示上游实际提供的模型。
- 所有模型都可以上传图片；新增文本文件上传，文件内容会转换成文本附加到消息中。
- 新增「粒子拖拽思考滑块」，可控制关闭 / 极简 / 低 / 中 / 高 / 极高 / 最大，并支持 OpenAI、DeepSeek、Anthropic、Gemini、Qwen/GLM 等思考程序。

## 功能

- 流式聊天，停止 / 重新生成 / 编辑 / 复制 / 删除消息
- 会话列表（新建、重命名、删除、拖拽排序）
- Masks 与提示词库
- Markdown、代码高亮、KaTeX、Mermaid
- 所有模型开放图片上传（浏览器内压缩；Service Worker 可把图片 Blob 存进 CacheStorage）
- 文本文件上传：支持 txt / md / json / csv / yaml / xml / html / css / js / ts / py / java / go / rs / sql 等文本类文件
- 思考控制：粒子拖拽滑块 + 思考程序选择器
- DALL·E 参数（尺寸 / 质量 / 风格）
- 本地数据导出 / 导入
- PWA manifest 与 Service Worker

## 环境变量

| 变量 | 必填 | 说明 | 示例 |
| --- | --- | --- | --- |
| `OPENAI_BASE_URL` / `BASE_URL` | 是 | 上游 OpenAI 兼容接口地址，不要带末尾 `/v1` | `http://your-api:46821` |
| `OPENAI_API_KEY` | 是 | 上游 API Key，只在服务端使用 | `sk-xxxx` |
| `CODE` / `PAGE_PASSWORD` | 是 | 网页访问密码；多个密码用英文逗号分隔 | `your-password` |
| `DEFAULT_MODEL` | 否 | 默认模型，需存在于上游 `/v1/models` | `cn:deepseek-v4.1-flash` |
| `SESSION_SECRET` | 否 | 会话签名密钥；不填时由 `CODE` 派生 | 随机长字符串 |

修改环境变量后重启容器即可，不需要重新构建镜像。

## 本地开发

需要 Node.js 18+ 和 Yarn 1.22。

```bash
cp .env.example .env.local
# 编辑 .env.local，填入真实的上游地址、Key 和访问密码
yarn install
yarn dev
```

打开 http://localhost:3000 ，输入 `CODE` 中设置的密码登录。

生产构建与本地运行：

```bash
yarn build
yarn start
```

`yarn build` 会输出 standalone 服务端（`.next/standalone`），`yarn start` 使用 Next.js 生产服务器运行。

## Docker 部署

镜像使用多阶段构建：Node 阶段执行 `yarn build`，最终镜像只包含 standalone 服务端、静态资源和 `public`，以非 root 用户运行。

```bash
docker build -t nextchat .
docker run -d -p 3000:3000 --name nextchat \
  -e OPENAI_BASE_URL=http://your-api:46821 \
  -e OPENAI_API_KEY=sk-xxxx \
  -e CODE=your-password \
  -e DEFAULT_MODEL=cn:deepseek-v4.1-flash \
  -e SESSION_SECRET=please-change-me \
  nextchat
```

或者使用 `docker-compose.yml`：

```yaml
services:
  nextchat:
    image: ghcr.io/ikun5200/nextchat:latest
    container_name: nextchat
    ports:
      - "31234:3000"
    environment:
      OPENAI_BASE_URL: http://your-api:46821
      OPENAI_API_KEY: sk-xxxx
      CODE: "your-password"
      DEFAULT_MODEL: cn:deepseek-v4.1-flash
      SESSION_SECRET: please-change-me
    restart: unless-stopped
```

```bash
docker compose up -d
```

> 镜像本身不包含 API Key、访问密码或上游地址；这些值只在容器运行时通过环境变量注入。

## Vercel 部署

1. 在 Vercel 导入本仓库。
2. Framework Preset 选择 **Next.js**（仓库中的 `vercel.json` 已声明）。
3. 在项目的 Environment Variables 中配置 `OPENAI_BASE_URL`、`OPENAI_API_KEY`、`CODE`、`DEFAULT_MODEL`、`SESSION_SECRET`。
4. 部署后访问站点，输入 `CODE` 登录。

Vercel 的 Serverless Function 会运行 `/api/openai` 代理；上游 Key 不会下发到浏览器。

## 登录与会话

- 登录页与主页面使用同一套主题变量和视觉风格，适配 PC 与手机。
- 密码通过 `CODE`（或 `PAGE_PASSWORD`）设置，支持多个密码。
- 登录成功后写入 `nextchat_session` HttpOnly Cookie，`SameSite=Lax`，有效期 7 天。
- 在 HTTPS 反向代理后面会自动使用 `Secure` Cookie（读取 `x-forwarded-proto`）。
- 设置页提供「退出登录」，会清除会话 Cookie。

## 模型列表

- 不再维护内置模型列表。
- 页面加载后请求服务端 `/api/config` 获取默认模型，再通过 `/api/openai/v1/models` 拉取上游模型列表。
- 如果上游没有返回 `DEFAULT_MODEL`，前端会自动把它补进列表，保证默认模型始终可选。
- 如果上游模型列表请求失败，界面只保留默认模型，不影响已有会话。

## 思考控制

设置 → 思考控制（对话设置里也有）提供：

- **思考程序**：自动、OpenAI `reasoning_effort`、DeepSeek `thinking`、Anthropic adaptive、Anthropic `budget_tokens`、Gemini `thinkingLevel`、Gemini `thinkingBudget`、Qwen/GLM `enable_thinking`、全兼容广播。
- **思考强度**：关闭 / 极简 / 低 / 中 / 高 / 极高 / 最大，对应 `none` / `minimal` / `low` / `medium` / `high` / `xhigh` / `max`，以及不同的 token 预算。
- 自动模式不发送任何思考参数，完全使用上游默认行为。
- 选择与当前模型匹配的思考程序效果最好；不确定上游实现时可以选择「全兼容」，同时发送各厂商参数（大多数 OpenAI 兼容网关会忽略不认识的字段）。

## 文件上传

- 图片：所有模型都显示上传入口，最多 3 张，浏览器内压缩。
- 文件：最多 5 个，单个不超过 2MB，文本总长度不超过 200,000 字符。
- 只读取文本类文件；二进制文件会提示不支持。
- 文件内容会以 `--- 文件：文件名 ---` 的形式附加到用户消息中，随聊天一起发送。
- 超长文件会截断并标注 `[文件内容已截断]`。

## 安全说明

- 上游 URL 和 Key 不会出现在客户端构建产物中；已在构建后检查 `.next/static`。
- 浏览器只能访问同源 `/api/openai/v1/*`，代理会剥离 `Cookie`、`Authorization` 等请求头并注入服务端 Key。
- 未登录访问页面会跳转到 `/login`；未登录访问 API 返回 401。
- 没有配置 `CODE` 时，页面会提示配置错误并拒绝进入，不会以无密码状态开放。
- 建议通过 HTTPS 反向代理暴露服务，并设置一个随机的 `SESSION_SECRET`。

## 已移除功能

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
- Tauri 桌面壳

## 许可证

MIT。基于 [NextChat](https://github.com/ChatGPTNextWeb/NextChat)（作者 ChatGPTNextWeb）。
