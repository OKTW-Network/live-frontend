# live-frontend

[OKTW Live](https://live.oktw.one/) 的錄影與直播前端。這份 README 同時寫給人和 AI Agent：動手前先讀完「不可違反的規則」。

資料來源：

- `/record/list.json`：所有錄影（ffprobe 輸出，取檔名、長度、大小，過濾空項目與 0 byte）
- `/live/<streamer>.m3u8`：回 200 代表正在直播
- `/record/<name>.{jxl,avif,png}`：縮圖，依序 fallback
- `wss://live.oktw.one/ws`：聊天與彈幕

技術：Vue 3、Tailwind CSS 4、Vite、純 JavaScript（ES2022+ 模組）、`@vueuse/core`、Heroicons（CDN）、pnpm、Vitest、ESLint + Prettier。

## 快速開始（正式 build）

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm build
```

- 需要 Node 26 以上（目前的 LTS，見 `package.json` 的 `engines`）；pnpm 版本由 `packageManager`（`pnpm@12.22.0`）鎖定，透過 `corepack enable` 使用。
- 產出在 `dist/`，是純靜態檔案。`vite.config.js` 設 `base: ''`，資源都用相對路徑，可以放在任何路徑底下。
- 部署到與 `/record`、`/live` 同一個網域：前端預設用同源路徑讀資料。資料在別的網域時，build 前設定 `VITE_BACK_URL`（見 `.env.example`）。

## 開發與驗證

本機沒有 `/record`、`/live` 的資料，開發時用 Vite 的 reverse proxy 轉到正式站：

```sh
pnpm install
OKTW_LAN_PROXY_TARGET=https://live.oktw.one pnpm dev
```

- `OKTW_LAN_PROXY_TARGET` 有設定時，`vite.config.js` 會把 `/live` 與 `/record` 轉到該網址（`changeOrigin`、跟隨 redirect），瀏覽器看到的是同源請求，不會遇到 CORS。沒設定就不啟用 proxy，`list.json` 讀不到，畫面會顯示錯誤頁。
- 要在手機上看效果，加 `--host`：`OKTW_LAN_PROXY_TARGET=https://live.oktw.one pnpm dev --host`，再用終端機印出的區網網址開啟。
- 驗證正式 build 的效果（檔案大小、字型與載入順序）：`pnpm build` 後執行 `OKTW_LAN_PROXY_TARGET=https://live.oktw.one pnpm preview`。`vite preview` 沿用同一組 proxy 設定。
- proxy 只轉 HTTP。聊天 WebSocket 一律直連正式站 `wss://live.oktw.one/ws`，送訊息測試請看「不可違反的規則」。
- 送出前的檢查：

```sh
pnpm lint      # ESLint（含 ES6+ 語法下限）+ 單位檢查（scripts/check-units.js）
pnpm test      # Vitest
pnpm build     # 建置 dist/（ES2022）
pnpm format    # Prettier 格式化 src/ 與 scripts/
```

## 架構地圖

```
.
├── index.html                      載入 Geist 字型 CSS 與 CDN 版 hls.light.min.js（帶 SRI），preconnect jsDelivr
├── .github/workflows/node.js.yml   CI：Node 26 + pnpm lint / test / build
├── scripts/
│   └── check-units.js              掃描 src/ 的 .vue 與 .css，檢查單位規則（pnpm lint 會跑）
└── src/
    ├── main.js                     掛載 Vue app，啟動首次繪製後字型載入
    ├── fonts.js                    FCP 後載入 Noto Sans TC，抓完畫面字元切片再加 html.fonts-ready
    ├── App.vue                     依錯誤／年齡確認／路由切換畫面、同步頁面標題；WatchPage 獨立拆 chunk
    ├── style.css                   設計 token（shadcn zinc 語意色、--space-*、--text-*）、字型 stack 與基礎樣式
    ├── route/                      hash 路由
    │   ├── hash.js                 純函式：解析、組網址、舊網址轉換
    │   └── useHashRoute.js         共用路由狀態
    ├── data/
    │   └── records.js              list.json 解析、排序、建立查詢索引（byName / byStreamer）與直播檢查
    ├── composables/                全站共用狀態
    │   ├── useMedia.js             錄影／直播
    │   ├── useChat.js              聊天 WebSocket
    │   ├── chatProtocol.js         frame 編解碼
    │   └── usePreferences.js       localStorage
    ├── layouts/
    │   ├── AppShell.vue            桌機側欄／手機頂欄 + 抽屜（UiSheet）、主捲動區、Skip to content 與回到頂端按鈕
    │   └── headerScroll.js         手機頂欄捲動狀態機（純函式）：頂端跟內容一起捲、過 75% 高度淡出；往上累積 75% 高度滑入；停在半途由 main 的 CSS scroll snap（proximity）吸回頂端或吸上；main 上的 --header-h 與 .header-revealed 供頁面釘住內容（觀看頁的直向手機播放器）
    ├── pages/
    │   └── WatchPage.vue           觀看頁：組裝播放器與彈幕 slot 元件、管理頻道連線與 :t= 起始時間（獨立 chunk）
    ├── components/                 頁面元件
    │   ├── PlaylistView.vue        播放清單（virtual list）
    │   ├── rowWindow.js            virtual list 要掛載的列範圍（純函式）
    │   ├── RecordCard.vue
    │   ├── StreamerList.vue
    │   ├── HeaderBlock.vue
    │   ├── AgeRestrictPage.vue
    │   └── ui/                     設計系統基礎元件（UiButton、UiCard、UiDropdownMenu、UiSheet、UiToast、UiInputGroup…）
    ├── modules/player/             播放器（index.js 匯出 Player）
    │   ├── Player.vue
    │   ├── useHlsPlayback.js
    │   ├── useAutoHide.js
    │   ├── useVolumeBoost.js
    │   ├── usePlayerShortcuts.js
    │   ├── useTapGestures.js
    │   ├── components/             子元件：ActionToast、VolumeControl
    │   └── danmaku/                彈幕圖層（含 reduced-motion 清單）、軌道分配（lanes.js）、輸入列、開關、觀看人數
    └── util/
        └── format.js               秒數（HH:MM:SS）與日期時間格式化
```

## 不可違反的規則

改了就是 bug。每條都附上原因。

- **網址格式不能改**：`#<streamer>`、`#<streamer>/live`、`#<streamer>/<file>[:key=value…]`（例如 `:t=120`）。外面已有大量分享連結；`src/route/hash.js` 的 `migrateLegacyHash` 舊網址轉換規則只能新增，不能刪。
- **hls.js、字型與圖示走 CDN**（`index.html`、`src/fonts.js`、`src/components/ui/UiIcon.vue`）：原站流量要付費，CDN 不用。打包進 bundle 的每個位元組都算原站流量；新增依賴前先量 gzip 大小並寫在 PR 裡。
- **英文字型阻擋渲染、中文字型不阻擋**：Geist 很小，CSS 直接放 `index.html`。Noto Sans TC 很大，由 `src/fonts.js` 在 FCP（或 `load` 後兩幀 fallback）後才載入，載完畫面上用到的非 ASCII 字元切片再加 `html.fonts-ready` 一次換掉字型（之前中文用系統字型）。不要把 Noto Sans TC 移回 `index.html` 的 `<link>`。
- **localStorage key 不能改名**（`src/composables/usePreferences.js`）：`adult`、`config_nickname`、`player_volume`、`config_quality`、`danmaku_enabled`。改名會讓回訪使用者的設定歸零、年齡確認重新跳出。
- **聊天 WebSocket 連的是正式站**（`wss://live.oktw.one/ws`）：開發時送出的訊息真實觀眾看得到。測試送訊息只在 `#test/live` 做，或在無頭瀏覽器替換 `WebSocket`。
- **聊天訊息一律用 `chatProtocol.js` 組**（`JSON.stringify`）：不要用字串內插組 JSON，引號會壞掉也能注入欄位。
- **播放器熱路徑直接寫 DOM**（`src/modules/player/Player.vue`）：`timeupdate` / `seeking` 時進度條值、`aria-valuetext` 與時間文字由 `writeProgressDom` 直接寫入，控制列隱藏且未拖曳時整段跳過。改成響應式綁定會讓 Firefox 播放卡頓。
- **聊天狀態不能經過 Player 的 props**（`WatchPage.vue`、`Player.vue`）：彈幕元件各自呼叫 `useChat()`，透過 `#overlay`、`#title-extra`、`#actions`、`#controls` slot 放進 `Player`。slot 內容若在父層讀取響應式資料會算進 `Player` 的 render，導致每則訊息都重繪播放器。
- **播放清單是 virtual list**（`PlaylistView.vue`、`rowWindow.js`）：只掛載目前畫面加上下各一個畫面（`overscan = 1`）的列，其餘用上下兩個 spacer（列數 × 量測列高 − row gap）撐出高度，容器設 `[overflow-anchor:none]`。同一列卡片必須等高，不要在卡片加 `content-visibility`（畫面外的卡片會回報假高度，量測會錯）。

## 語法規則

純 JavaScript，下限 ES6（ES2015），可以用到 ES2022（`build.target`）。`pnpm lint` 由 `eslint.config.js` 強制：

- 只用 ES module（`import` / `export`）；`require()`、`module.exports` 會報錯。
- `const` / `let`，不用 `var`；沒重新賦值就用 `const`。
- 有現代寫法就用現代寫法：箭頭函式 callback、物件簡寫、template literal（script 與 template 都檢查）、rest / spread（不用 `arguments`、`apply`、`Object.assign({}, …)`）、`**`、`Object.hasOwn`。

## 註解規則

- 只在關鍵 method，以及「沒有註解就無法正確理解語意」的地方寫註解（例如「為什麼這樣做」、隱含的限制、資料形狀）。其他地方不寫註解：重述程式碼、分段分隔線、樣板註解都刪掉。
- 用簡潔清楚的英文，直接陳述事實，給明確的正面描述。避免防禦式措辭與過度鋪墊。
- 嚴格禁用否定對比句型（「不是⋯⋯而是⋯⋯」、「並非⋯⋯而是⋯⋯」，英文的 `X, not Y`、`instead of`、`rather than`）。表達觀點時直接說明事物本身，省略否定描述。
- 除非必要，不放 references（檔案路徑、網址、來源出處）。

```js
// ✗ shallowRef: a deep ref would proxy the engine, and the checks would always bail out.
// ✓ shallowRef keeps the engine unproxied, so the `hls.value !== engine` checks compare the real object.
```

## 樣式規則

`pnpm lint` 會透過 `scripts/check-units.js` 自動檢查前兩條（掃描 `src/` 內所有 `.vue` 與 `.css`）。

- 間距與字級優先用語意 token：`--space-*`（`3xs`～`2xl`，對應 `p-md`、`gap-xs` 等）與 `--text-*`（`text-heading`、`text-title`、`text-display`、`text-danmaku`），或明確的 `rem`（如 `w-[5rem]`）。Tailwind 數字尺度（如 `p-2`、`h-9`）本身是 rem 倍數，可用但優先用語意 token。
- 禁止任意 `px`（僅 `border`、`ring`、`shadow`、`outline`、`divide` 相關 utility 與對應 CSS 屬性例外）；全面禁止 `em`。
- 版面用 flex / grid 搭配 `fr` 或 `%`。
- 標題用 `clamp()` token：`text-heading`、`text-title`、`text-display`；彈幕字級 `text-danmaku` 以 `cqi` 依播放器寬度（`@container`）縮放。
- 深淺色跟著 `prefers-color-scheme`，色彩一律用語意 token（`bg-background`、`text-muted-foreground`、`text-live`、`bg-brand`），不寫死色碼。疊在影片上的播放器控制列與彈幕例外，固定白字（`.player-button` / `.player-slider`）。

## 設計系統

- `src/components/ui/` 參考 shadcn/ui（zinc 配色）的外觀與 API 命名（`UiButton` 的 `variant` / `size` / `as`、`UiDropdownMenu`、`UiSheet`、`UiToast`、`UiInputGroup`…），用純 Tailwind 自己寫。新增零件前先看 shadcn 對應元件。
- 不安裝 shadcn、shadcn-vue、Reka UI、cva、tailwind-merge、clsx。variant 與 size 用元件內的小對照物件。
- 元件不合併外部 class：要覆蓋與元件內建衝突的 utility 時加 `!`（例如 `justify-start!`、`fixed!`），或把樣式放在內層元素。
- 圖示只用 Heroicons（`24/outline`），一律透過 `<UiIcon name="play" />`：從 jsDelivr 的 `heroicons@2.2.0` 載入 SVG，以 CSS mask 用 `currentColor` 著色。不要裝 `@heroicons/vue` 或把 SVG 打包進 bundle。`UiIcon` 本身 `aria-hidden`，名稱給外層的按鈕或連結。

## Accessibility 慣例

- **標題層級與頁名**：視覺無標題的區域保留 `sr-only` 的 `<h1>` / `<h2>`（`AppShell`、`AgeRestrictPage`、`PlaylistView`），並由 `App.vue` 用 `useTitle` 同步文件標題。
- **Skip link 與焦點管理**：hash routing 佔用 `location.hash`，`AppShell` 的「Skip to content」直接 `main.focus()`（`<main tabindex="-1">`），不用 `#main`；點「Back to top」後也把焦點移回 `<main>`，避免按鈕消失後焦點遺失。
- **抽屜與選單鍵盤支援**：`UiSheet` 設 `role="dialog"` + `aria-modal="true"`、鎖定 body 捲動、困住 Tab 焦點，Escape 關閉並還原焦點；`UiDropdownMenu` 實作 `menu` / `menuitem` / `menuitemradio`、上下鍵巡覽、Escape 還原焦點，並 `stopPropagation()` 避免觸發播放器快捷鍵。
- **播放器與輸入體驗**：鍵盤焦點在控制項（`:focus-visible`）或輸入中時控制列不自動隱藏；進度條與音量滑桿提供 `aria-label` 與 `aria-valuetext`；`usePlayerShortcuts` 區分鍵盤 Tab 聚焦與滑鼠點擊避免 Space/Enter 衝突；`DanmakuInput` 檢查 `event.isComposing` 避免中文輸入法確認選字時誤送。
- **狀態提示與語意標註**：`UiToast` 的 `role="status"` / `aria-live="polite"` 容器保持常駐掛載；純裝飾圖示、spacer 與彈幕圖層加 `aria-hidden="true"`；純圖示按鈕給 `aria-label`，切換按鈕給 `aria-pressed`，目前頁面連結給 `aria-current="page"`，`RecordCard` 用單一 `aria-label` 整合朗讀內容。
- **尊重 `prefers-reduced-motion`**：啟用減少動態時，`DanmakuLayer` 改以左下角最多 4 則的淡出清單取代飛越彈幕，`AppShell` 回頂端改用即時捲動（`behavior: 'auto'`）。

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

有副作用的程式（composable、元件）把邏輯抽成純函式再測，例如 `chatProtocol.js`、`danmaku/lanes.js`、`components/rowWindow.js`、`src/fonts.js` 的 `cjkCharacters`、`scripts/check-units.js` 的 `findViolations`。

## 工作流程

1. 動手前先讀「不可違反的規則」。
2. 改純函式就補對應測試；新增舊網址轉換規則一定要加進 `src/route/hash.test.js` 的表。
3. Commit 訊息使用 Conventional Commits（例如 `feat:`、`fix:`、`refactor:`、`test:`、`docs:`、`chore:`）。
4. 送出前跑 `pnpm lint && pnpm test && pnpm build`，並在桌機寬度與約 390px 手機寬度確認深淺色畫面。
