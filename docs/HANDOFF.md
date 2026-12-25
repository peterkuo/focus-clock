# 專注鐘（focus-clock）交接

## 目前狀態（2026-12-25）

- **已發布與本版進度（`v004`）**：
  - 前一正式版 `v003`（`df9a783`，已封存至 `history/v003.html`；連同既有的 `v002`、`v001` 一併由 `history/index.json` 管理）。
  - 本版 `v004` 依 `webapp-kit` `d6540e5` 完成 R2 規範全面升級、UI 細節打磨、GitHub Actions CI 與 `v003` 封存：
    - **四層知識庫**：升級 `docs/KNOWLEDGE.md` 為四層結構（保留既有憲法原則、產品願景、技術真相與踩坑解法）。
    - **穩健性底線**：`focus-clock.session` 新增 `schemaVersion: 1`（支援舊版無痛遷移、毀損 JSON／非物件／異常 schema 安全降級、`paused`/`chime` 型別矯正）；新增全域 `window.error`／`unhandledrejection` 逃生出口（`#errorBar`＋18 語系 `errorNotice`/`reloadApp`/`resetApp`，採 `localStorage.removeItem` 與 `history.go(0)` 相容離線檔與歷史封存 CSP）；強化 `history.replaceState` 與 `progressAnimation.effect` 空值防護；維持嚴格零外部 CDN 依賴。
    - **系列一致性與 UI 打磨**：對齊共用 CSS Design Tokens（`--bg`/`--surface`/`--ink`/`--accent`/`--line`/`--radius`/`--tap-min: 44px`）、補齊 `@media (prefers-reduced-motion: reduce)`、補齊 Open Graph（`og:type`/`og:title`/`og:description`；`og:url`/`og:image` 置於 `web:head` 內保持離線檔純淨）；新增 `?` 開啟說明快捷鍵與 `aria-keyshortcuts="?"`；Help／Audio 支援背景點擊關閉；R053 `#shareStatus` 複製成功改為 `<dialog>` 頂層 `position: fixed` 無位移 Toast（1.8 秒自動淡出）；打磨暗色 `<dialog>` 細捲軸、`.byline` 對比度、`×` 關閉鍵光學置中、`#offline` 排版、按鈕 hover／press 微回饋、數值輸入框邊框與 `#errorBar` 桌機單行寬度。
    - **CI 與煙霧測試**：新增 `.github/workflows/verify.yml` 與 Silent-on-Pass `tools/smoke.mjs`（含桌機／手機與發布後 Pages `--url` 檢查）。
  - 公開目錄 `webApps` 本輪未改動，交由協調者統一批次同步。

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

## 驗證結果（2026-12-25，v004 本機）

- **自動化單元與靜態測試**：`node --test tools/verify.mjs` **31/31 通過**（含 R042、R045 單一連結白名單、R053 18 語系、R2 `schemaVersion` 遷移與損毀降級、逃生出口、Design Tokens、`prefers-reduced-motion`、OG 標籤與 `history/v003.html` 隔離驗證）。
- **無頭 Edge CDP 煙霧測試**：**27/27 通過**（桌機 `1280x800`、手機 `390x844`、窄屏 `320x568` 與阿拉伯文 RTL「？」無水平溢位；驗證 `v004 by TaiOne`、觸控目標 ≥ 44px、OG 標籤、`localStorage` `schemaVersion: 1` 重整還原與毀損 JSON 安全降級、`?` 開說明／`Esc` 關彈窗／背景點擊關 Help、R053 `#shareApp` 複製乾淨網址與零位移 1.8 秒自動淡出 Toast、`#errorBar` 逃生出口顯示／關閉、`prefers-reduced-motion`、`offline.html`（`file://`）；`console.error`: 0、`pageerror`: 0、失敗請求: 0）。

## 待追蹤與實機待測

- **待追蹤**：R045（#2717）／R078（#2750）待 `webapp-kit` 範本定案後對齊；`webApps` 公開目錄待協調者批次同步（或於網路可連 `github.io` 時補跑 `node tools/publish-app.mjs focus-clock --sync`）；確認 GitHub Actions `Verify Web App` 首次執行通過。
- **實機與外部後台待測**：iPhone／iPad Safari 與 Android Chrome 實機安裝名稱、頂端清晰度與手勢區、螢幕鍵盤遮擋與捲動、原生系統分享選單（`navigator.share`）、分割畫面、實際聽音與音質、鎖屏提醒、長時間常亮、觸控長按選字貼上；GoatCounter 後台收件與 Search Console 驗證／索引狀態。
