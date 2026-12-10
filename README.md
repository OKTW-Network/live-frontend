# live-frontend

[OKTW Live](https://live.oktw.one/) 的錄影與直播前端。這份 README 同時寫給人和 AI Agent：動手前先讀完「不可違反的規則」。

資料來源：

- `/record/list.json`：所有錄影（ffprobe 輸出，只有檔名、長度、大小）
- `/live/<streamer>.m3u8`：回 200 代表正在直播
- `/record/<name>.{jxl,avif,png}`：縮圖
- `wss://live.oktw.one/ws`：聊天（彈幕）

技術：Vue 3、Tailwind CSS 4、Vite、純 JavaScript（ES2022+ 模組）、pnpm、Vitest。

## 快速開始

```sh
pnpm install
OKTW_LAN_PROXY_TARGET=https://live.oktw.one pnpm dev   # 透過 proxy 讀正式站資料
pnpm lint    # ESLint + 單位檢查（scripts/check-units.js）
pnpm test    # Vitest
pnpm build
```

- Node 22 以上；pnpm 版本由 `package.json` 的 `packageManager` 鎖定（`corepack enable`）。
- `VITE_BACK_URL` 可改資料來源的網域（見 `.env.example`），正式環境不需要。

## 架構地圖

```
src/
  main.js  App.vue        進入點；App 依網址決定顯示清單或觀看頁
  style.css               設計 token（shadcn 語意色、--space-*、--text-*）與基礎樣式
  route/                  hash 路由：hash.js 純函式（解析、組網址、舊網址轉換）+ useHashRoute 共用狀態
  data/records.js         list.json 解析、索引、直播檢查（純函式為主）
  composables/            全站共用狀態：useMedia（錄影/直播）、useChat（WebSocket）、usePreferences（localStorage）
  layouts/AppShell.vue    桌機側欄 / 手機頂欄 + 抽屜，主捲動區
  pages/WatchPage.vue     播放器 + 彈幕；獨立 chunk，清單頁不會下載
  components/             頁面零件（StreamerList、PlaylistView、RecordCard、AgeRestrictPage…）
                          PlaylistView 是 virtual list，rowWindow.js 決定要掛載哪些列
  components/ui/          設計系統元件（shadcn/ui 設計語言，自己用 Tailwind 寫）
  modules/player/         播放器：Player.vue + use*.js composables + 子元件
  modules/player/danmaku/ 彈幕圖層、輸入列、開關、觀看人數、軌道分配
  util/format.js          時間格式
scripts/check-units.js    樣式單位檢查（pnpm lint 會跑）
```

## 不可違反的規則

改了就是 bug。每條都附上原因。

- **網址格式不能改**：`#<streamer>`、`#<streamer>/live`、`#<streamer>/<file>[:key=value…]`（例如 `:t=120`）。外面已經有大量分享連結。`migrateLegacyHash` 的舊網址轉換規則只能新增，不能刪。
- **hls.js 與字型走 CDN**（`index.html`）：原站流量要付費，CDN 不用。打包進 bundle 的每個位元組都算原站流量；新增依賴前先量 gzip 大小並寫在 PR 裡。
- **英文字型阻擋渲染、中文字型不阻擋**：Geist 很小，它的 CSS 直接寫在 `index.html`。Noto Sans TC 很大，由 `src/fonts.js` 在首次繪製後才載入，載完畫面上用到的切片再加上 `html.fonts-ready`，一次換掉字型（之前中文用系統字型）。不要把 Noto Sans TC 改回 `index.html` 的 `<link>`。
- **localStorage key 不能改名**：`adult`、`config_nickname`、`player_volume`、`config_quality`、`danmaku_enabled`。改名會讓回訪使用者的設定歸零、年齡確認重新出現。
- **聊天 WebSocket 連的是正式站**：開發時送出的訊息真實觀眾看得到。要送訊息測試只在 `#test/live` 做，或在無頭瀏覽器裡用假的 `WebSocket`。
- **聊天訊息一律用 `chatProtocol.js` 組**（`JSON.stringify`）：不要用字串內插組 JSON，引號會壞掉也能注入欄位。
- **播放清單是 virtual list**：只掛載目前畫面加上下各一個畫面的列，其餘用上下兩個 spacer 撐出高度（列數 × 量到的列高）。同一列的卡片必須等高，不要在卡片上加 `content-visibility`（畫面外的卡片會回報假高度，量測就錯了）。
- **播放器熱路徑直接寫 DOM**：`timeupdate` 時進度條與時間文字由 `writeProgressDom` 直接寫入，控制列隱藏時整段跳過。改成響應式綁定會讓 Firefox 播放變卡。
- **聊天狀態不能經過 Player 的 props**：彈幕相關元件自己呼叫 `useChat()`，以 slot 放進 Player。slot 內容若讀取響應式資料，會被算進 Player 的 render，導致每則訊息都重繪播放器。

## 樣式規則

`pnpm lint` 會自動檢查前兩條。

- 間距與字級只用 token 或明確的 rem：`p-md`、`gap-xs`（對應 `--space-*`）、`text-sm`、`text-heading`（`--text-*`），或 `p-[0.75rem]`。Tailwind 數字尺度（`p-2`）是 rem 倍數，可用但優先用語意 token。
- 禁止任意 px（只有 border、shadow、ring、outline 可以）；禁止 em。
- 版面用 flex / grid 搭配 `fr` 或 `%`。
- 標題用 clamp token：`text-heading`、`text-title`、`text-display`；彈幕字級 `text-danmaku` 依播放器寬度（`cqi`）縮放。
- 深淺色跟著 `prefers-color-scheme`，色彩一律用語意 token（`bg-background`、`text-muted-foreground`、`text-live`、`bg-brand`），不要寫死顏色。播放器疊在影片上的控制列例外，固定白字。

## 設計系統

- `components/ui/` 參考 shadcn/ui 的外觀與 API 命名（Button 的 `variant` / `size`、DropdownMenu、Sheet…），用 Tailwind 自己寫。新增零件時先看 shadcn 對應元件。
- 不安裝 shadcn、shadcn-vue、Reka UI、cva、tailwind-merge、clsx。variant 用元件內的小對照物件。
- 元件不合併 class：要覆蓋與元件內建衝突的 utility 時加 `!`（例如 `justify-start!`），或把樣式放在內層元素。
- 圖示只用 `@heroicons/vue`（24/outline）。

## 測試風格

Vitest，只用 `describe` / `it` / `expect`；每個 `it` 驗一件事，同類輸入用 `it.each` 表格；不用 snapshot、不 mock DOM 或網路。只測純函式，測試檔放在被測檔案旁邊（`*.test.js`）。

```js
import { describe, it, expect } from 'vitest'
import { formatHash, parseHash } from './hash.js'

describe('parseHash', () => {
  it.each([['cute_panda/live', { streamer: 'cute_panda', isLive: true }]])('%s', (hash, expected) => {
    expect(parseHash(hash)).toMatchObject(expected)
  })

  it('round-trips through formatHash', () => {
    const hash = 'cute_panda/cute_panda-1698758357:t=120'
    expect(formatHash(parseHash(hash))).toBe(hash)
  })
})
```

有副作用的東西（composable、元件）把邏輯抽成純函式再測，例如 `chatProtocol.js`、`danmaku/lanes.js`。

## 工作流程

1. 動手前讀「不可違反的規則」。
2. 改純函式就補對應測試；新增舊網址轉換規則一定要加進 `route/hash.test.js` 的表。
3. 送出前跑 `pnpm lint && pnpm test && pnpm build`，並在桌機寬度與約 390px 寬度看過畫面（深淺色各一次）。
