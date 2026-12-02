# ClearCaption · 0.1.0 development preview

ClearCaption is an ICS4U project for classroom captions, seven-language translation, and editable study notes. It includes a marketing website, a web workspace, a Windows desktop application, and Intel / Apple silicon Mac applications.

## 当前状态

- 已实现：介绍页、工作台界面、讲课语言、字幕输出和笔记语言均提供英语、法语、中文、西班牙语、葡萄牙语、印地语和阿拉伯语。网站选择的界面语言会带入工作台。免账号演讲/独立听课/课堂码加入、透明置顶桌面字幕、账号、文字记录编辑与保存、笔记编辑、TXT / Markdown / PDF 导出。
- 讲课语言可选择自动识别或手动指定一种。说话时显示逐步更新的临时字幕；自动模式会逐步翻译成选定的输出语言，句末再用最终译文替换。课堂码加入者也能看到临时字幕。翻译、语言切换及网络调用会造成延迟，临时文字可能被修正；课后只保存最终识别原文，供人工核对。
- 示例演示使用预设文字、译文和笔记，明确标注，不会使用麦克风。
- 真实语音识别、翻译和 AI 总结已接入服务调用代码，需要有效的 Gemini API 密钥及相应服务额度。已使用真实密钥和合成课堂语音验证 Gemini API 转写链路；真实麦克风、不同口音及课堂环境仍需实测，不能把示例演示当作识别质量验证。
- 桌面 ZIP 为未签名开发测试包；没有 Apple 公证或 Windows 发布者签名。需要在目标 Windows / macOS 电脑上验证麦克风权限、透明置顶和导出。
- 网站入口支持访客访问；共享课堂的参与者仍须连接同一个服务。真实 AI 功能是否可用取决于该服务是否已配置密钥。
- 不自动发布到 Google Classroom。导出文件后，由老师自行上传。

## Run the source

Use Node.js 24. The desktop build embeds its own Node runtime.

This private source bundle includes your local Gemini `.env` configuration. Keep the ZIP and `.env` private; `.gitignore` excludes `.env` from Git. If you replace the key, edit `.env` and restart the server.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. For the desktop interface:

```sh
node node_modules/electron/install.js
npm start
```

The desktop application starts its bundled server on a random loopback port. Account data, transcripts and notes live in the operating system's ClearCaption application data directory. Accounts created on this device do not automatically exist on a different service. API keys can be entered in desktop Settings; they are saved using Electron safeStorage only when system encryption is available. They are never returned to the renderer. Changing the service signs you out.

## Use the demo

1. Choose **Explore the demo** on the website or in the workspace.
2. Choose automatic or manual spoken language and a fixed caption output language, then start the sample lesson. In automatic mode, the prewritten example cycles through all seven languages.
3. Try pause, the caption window and the translation selector.
4. End the session. Edit a transcript paragraph, load the clearly labelled sample notes, and export.

For a complete shared demo, start a presenter demo as a guest, then join its code from a separate browser or application connected to that same service. No account is required to present, listen independently, join, translate, generate notes, edit or export. Sign in only for a persistent personal session library.

The workspace has a lighter reading layout with the live caption beside the transcript. Floating captions can be dragged by their text or small handle; the browser keeps the position inside its viewport, while the desktop window remembers its position on screen.

Before starting a guest lesson, the app validates the browser's guest token with the current server. If the local database was replaced when unpacking a new build, the server issues a fresh guest token automatically.

## Live use

1. Configure `GEMINI_API_KEY` on the service host, or enter your own key in desktop Settings when using the local service. API usage is billed by the provider.
2. Choose Presenter or Independent listening as a guest or signed-in user. Disable the sample-demo checkbox.
3. Choose automatic detection for language switching, or specify one of the seven spoken languages manually. Pick the caption output language before starting, allow microphone access and start speaking.
4. Presenter mode publishes temporary captions and finalized text to the room. Guests choose their own translation. Temporary captions are not added to saved notes. Independent listening captures the listener's microphone; a distant speaker or noisy room will reduce accuracy.
5. End the session. Review the recognized original text and translations before generating notes. AI notes can be inaccurate; review them before sharing.

Desktop speech streams microphone audio over a WebSocket connection to the provider. There is no audio recorder and no saved audio file. ClearCaption saves only account data, finalized text and notes; classroom interim text is temporary. Provider processing/retention is governed by the configured provider's terms; “no recordings saved by ClearCaption” does not mean audio never leaves the device.

## Shared service

The same `server/api.mjs` runs locally with SQLite or on a Cloudflare Worker with D1. The marketing site and app use same-origin `/api/` routes. Shared classrooms require a reachable server with HTTPS, database storage, and an API key configured by the service owner. Desktop **Settings → Service URL** accepts an HTTPS origin, or localhost for development. Never place API keys in frontend files.

The website can be opened without a ClearCaption account. The hosted site's audience must also allow its visitors; app guest access does not bypass hosting permissions. For a shared class, configure every desktop app to the same reachable service URL. Native remote API requests send temporary guest, account or room tokens; they do not transmit an administrator's long-lived AI key.

The local server can bind to another interface using HOST and PORT for deployment behind an HTTPS reverse proxy. Browser microphone access requires a secure context (HTTPS or localhost).

## Data and access boundaries

- Passwords: salted PBKDF2 SHA-256 hashes. Login bearer tokens are random, stored as hashes server-side, and expire after 7 days. This first version has no email verification or password reset.
- Guests: the app obtains a random 24-hour guest token automatically, without registration or an email. Its hash is stored separately from accounts. Guest tokens are scoped to the connected service and are cleared when switching desktop services. Guest session creation and AI requests have rate limits; guest tokens cannot read or save account history.
- Class codes: random 6-character join codes, limited join attempts. Anyone with the code can read the class as a guest; only its owner can publish or end it. Avoid including sensitive personal information in a shared demonstration.
- Live classes last at most 12 hours. Temporary shared-room text older than 24 hours is cleaned up when a new room is created. Ending a room prevents new joins and new text, while existing participants can finish exporting.
- Guest text remains in browser/app memory until leaving. Export it before closing. Signed-in session copies are stored on the connected service and can be deleted from the export menu.
- Saved sessions are isolated by account. API limits control excessive requests. A production school rollout still needs operational monitoring, account recovery, provider quota management, and an agreed classroom consent policy.

## Build and verify

```sh
npm test
npm run build
npm run package:desktop -- darwin x64
npm run package:desktop -- darwin arm64
npm run package:desktop -- win32 x64
```

Desktop packaging uses Electron 43.8.12 to retain macOS 12 compatibility. ZIP archives preserve macOS framework symlinks. The generated `.app` and `.exe` are development builds; code signing and notarization are separate release steps. Never disable system-wide security protections to open a build.

`server/schema.js` is the database schema. `npm run db:generate` creates versioned SQL migrations in `drizzle/`. The local server applies them at startup; the hosting workflow applies them to D1 before deployment. Do not edit already-applied migrations.

## Project map

| Directory | Purpose |
| --- | --- |
| web/ | Marketing page, downloadable release links, shared translations |
| web/app/ | Workspace, sample lesson, WebRTC speech client, caption window |
| desktop/ | Electron main process and isolated preload bridges |
| server/ | Shared API, local SQLite adapter, Worker entry point |
| drizzle/ | Versioned database migrations |
| scripts/ | Worker build and desktop packaging |
| tests/ | Account, room permissions, text persistence and provider-boundary tests |

## API references

- https://platform.openai.com/docs/guides/realtime-transcription
- https://platform.openai.com/docs/guides/realtime-webrtc
- https://www.electronjs.org/docs/latest/tutorial/security
- https://www.electronjs.org/docs/latest/tutorial/custom-window-styles#transparent-window

## Release verification boundary

Automated API tests and browser interaction checks cover the implemented flow. Live provider accuracy, latency, billing limits, real microphone behavior, and native Windows / Mac window behavior require target-device and configured-provider testing. Do not present this development preview as a production accessibility service.

## Gemini configuration

Create a local `.env` from `.env.example` and set `GEMINI_API_KEY`. The server reads this file on startup; restart `npm run dev` after changes. Optional `GEMINI_TEXT_MODEL` and `GEMINI_LIVE_MODEL` select the text-generation and Live transcription models separately. Legacy OpenAI model/key variables are not used.

Translation and notes use Gemini generateContent on the server. Live captions use the dedicated Gemini Live transcription model over WebSocket, with automatic or hinted language detection, mono 16-bit PCM at 16 kHz and an AudioWorklet. Only short-lived, single-use, model-constrained auth tokens reach the browser; the long-lived API key stays on the server. Audio is streamed for recognition and is not saved by ClearCaption. A network interruption obtains a new token and reconnects, but audio spoken during a connection gap may be lost. Unfinished recognition at session end is reported.

The default models are `gemini-3.5-flash-lite` and `gemini-3.5-transcribe-live`. Your Google project must have access and sufficient quota for both. A configured key indicator does not prove model access or quota. Desktop Settings accepts a Gemini key, encrypted in a separate `gemini-key.bin` file; an old OpenAI key is not reused.

Reference: https://aistudio.google.com/docs/live-api/live-transcribe and https://aistudio.google.com/docs/live-api/ephemeral-tokens

## Language selection

The interface, spoken-language hints, caption translation and notes support 50 curated languages from `web/shared/language-catalog.js`. Language menus include search and a fixed-height scrollable list. New UI and prewritten sample translations are generated static locale files, so switching the interface or running a sample does not call an external translation service. Recognition and live translation quality still vary by language, accent and microphone conditions. The locale dictionaries were machine-translated and should receive native-speaker review before a public release. Existing accounts, session data, role selection and appearance preferences are unchanged.

Recognition-language reference: https://aistudio.google.com/docs/live-api/live-transcribe#supported-languages
