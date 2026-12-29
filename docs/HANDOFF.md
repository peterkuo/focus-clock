# 專注鐘（focus-clock）交接

## v005 · 專注與休息的讀時（定案追溯）

只補定案依據與驗收索引，未變更產品。見 [知識庫第一層](KNOWLEDGE.md) 的 `keep-focus-clock` 與 [驗收範圍](../tools/test-profile.json)。相關修改先對照原例、邊界和恢復步驟。裝置能力另驗，索引不代表實機通過。


## 目前狀態（2026-12-26）

- **已發布與本版進度（`v005`）**：
  - 本版 `v005` 依 `docs/REVIEW.md` 完成 Top 3 高槓桿修繕與關鍵 Bug 修復（維持 B 配色與實體桌鐘定位）：
    - **靜音啟動（P0）**：將 `notice(t.warning)` 改為 `maybeWarnAudio()`，僅於開啟環境音或結束音且本工作階段尚未提醒過時顯示一次；純靜音啟動不再跳出 3.8 秒警告條，`screenOn()` wakeLock 被拒時亦靜默降級。
    - **圓環旋鈕、快捷鍵與 iOS 全螢幕鈕（P1）**：於 `#ring` 閒置時加上與弧線末端同步旋轉的圓點把手 `#knob`（拖曳時放大回饋、計時／暫停自動隱藏）；新增全域 `Space` 開始／暫停／繼續快捷鍵（避開彈窗、輸入框與其他按鈕／`#finish` 長按，`.quiet` 模式下一步喚醒並切換）；偵測 `document.fullscreenEnabled === false` 或無 `requestFullscreen` 時自動隱藏 `#full`。
    - **視覺與版面打磨（P2）**：移除 `#time` 與 `.timeFields input` 的 `Arial` 硬指定，改用系統無襯線等寬數字；為 `.quiet` 隱藏頂底欄加上柔和 `opacity` 淡出（尊重 `prefers-reduced-motion`）；將 `#finish` 納入 `aside` 正常流固定列並加上低對比外框與底色，避免矮螢幕貼邊溢出且不造成版面跳動；修正 Rest 模式 `#bar` 與 `#digits` 疊層關係避免焦點框壓過進度條；將「？」說明窗中的 iPhone / iPad 與 Android 安裝指引收進折疊 `<details id="installGuide">`。
    - 同步重建 `offline.html`（`v005`）並於 `tools/verify.mjs` 補上對應自動化測試。
  - 前一正式版 `v004`（含 R2 升級、`schemaVersion: 1`、`#errorBar`、R053 頂層 Toast 與 `history/v003.html` 封存）。
  - 公開目錄 `webApps` 改排入 `directory-queue` 佇列，留待總控統一同步。

## 規格與使用者已確認決策

- **定位與配色**：手機、平板優先，兼顧桌面。純黑背景、暖白數字（`#F2EFE6`）、16% 厚圓環，B 自然沉靜配色（綠 `#96B894` 專注、杏 `#DDB58C` 休息、灰 `#414541` 已過時間）。介面維持實體桌鐘感，新增功能前須先確認。
- **計時規則**：專注與休息各 1–60 分鐘（預設 25 / 5）。專注固定每圈 60 分鐘（每分鐘 6°）；休息為由右向左縮短的暖杏色橫條。暫停點數字可改本段剩餘分秒（00:01 至「60 分鐘 − 已經過時間」），保留已累積時間、今日累計與下輪預設，儲存後維持暫停。專注結束自動進入休息，休息結束等待手動開始。
- **防誤觸、選字與分享**：開始／暫停／繼續同位置；計時中 4.5 秒自動隱藏控制項、輕觸喚回；暫停後長按結束鍵 1.2 秒防誤觸；一般文字與讀數自由選取，僅 `#ring`、`#mainAction`、`#finish` 局部停用選取。R053 `#shareApp` 位於「？」說明頁頂端顯眼處（不增加主畫面按鈕），分享固定網址 `https://peterkuo.github.io/focus-clock/`。
- **今日累計、音訊與捷徑**：依本機時鐘推算（跨午夜只計當天交集），無帳號與跨裝置同步。僅以本機 Web Audio 即時合成環境音與結束音，無靜音音訊保活（R020）。僅支援 `?lang=` 語系參數且不自動開始（R035／R038 不適用）。

## 檔案分工、資料保存、更新與統計

- `index.html`、`style.css`、`app.js`、`locales.js`：介面、計時、`schemaVersion`、逃生出口、Web Audio 與 18 語系（含 `tools/directory-names.json`）。
- `site.js`、`sw.js`、`download.js`、`versions.js`：R037 清單入口辨識、瀏覽器／安裝版快取隔離、單檔下載與歷史版本載入。
- `tools/smoke.mjs`、`.github/workflows/verify.yml`：無頭瀏覽器煙霧測試與 GitHub Actions CI。
- `localStorage`：`focus-clock.session`（含 `schemaVersion: 1`）、`focus-clock.language`。
- `offline.html`：固定版本、不含統計與 `og:url`/`og:image`，保留 R042 `#moreApps` 連結。
- 統計：GoatCounter 僅在正式站固定路徑 `/focus-clock/` 記數，排除參數、預覽、離線與下載檔。

## 本機預覽、測試與發布指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

- 確認 `git rev-parse --show-toplevel` 為 `focus-clock` 後執行。獲准發布後於乾淨 `main` 推送並核對 `origin/main`、Pages 部署、`version.js`、`offline.html`、`history/index.json` 與公開目錄 `webApps`。

## 驗證結果（2026-12-26，v005 本機）

- **自動化單元與靜態測試**：`node --test tools/verify.mjs` **32/32 通過**（含新增 `v005` 靜音啟動、圓環旋鈕、Space 快捷鍵、全螢幕隱藏、字體與版面回歸驗證）。
- **共用庫靜態與煙霧驗收**：`stability-lint.mjs focus-clock` **0 error / 0 warn**；`stability-smoke.mjs focus-clock` **5/5 gates 通過**。

## 待追蹤與實機待測

- **待追蹤**：R045（#2717）／R078（#2750）待 `webapp-kit` 範本定案後對齊；`webApps` 公開目錄待協調者批次同步（或於網路可連 `github.io` 時補跑 `node tools/publish-app.mjs focus-clock --sync`）；確認 GitHub Actions `Verify Web App` 首次執行通過。
- **實機與外部後台待測**：iPhone／iPad Safari 與 Android Chrome 實機安裝名稱、頂端清晰度與手勢區、螢幕鍵盤遮擋與捲動、原生系統分享選單（`navigator.share`）、分割畫面、實際聽音與音質、鎖屏提醒、長時間常亮、觸控長按選字貼上；GoatCounter 後台收件與 Search Console 驗證／索引狀態。
