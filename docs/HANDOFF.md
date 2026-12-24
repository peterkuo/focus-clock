# 專注鐘（focus-clock）交接

## 目前狀態（2026-12-25）

- **已發布與本版進度（`v003`）**：
  - 前一正式版 `v002`（`9ecb0f6`，已封存 `v001` 至 `history/v001.html`；Pages API `built`，前次公開目錄同步因終端直連 `peterkuo.github.io:443` 逾時待補）。
  - 本版 `v003` 新增 **R053 分享按鈕**：依純個人即時工具歸類，將 `#shareApp` 置於「？」說明頁頂端顯眼處（不增加主畫面按鈕），固定分享正式網址 `https://peterkuo.github.io/focus-clock/`，支援 Web Share API → Clipboard API → `execCommand('copy')` → 可選取網址降級，涵蓋 18 語系與 `offline.html`。
  - 已送出共通規範提案 `R078`（回條 `id: 2750`，`focus-clock-6a4cfea0-r042-template-18langs`）。

## 規格與使用者已確認決策

- **定位與配色**：手機、平板優先，兼顧桌面。純黑背景、暖白數字（`#F2EFE6`）、16% 厚圓環，B 自然沉靜配色（綠 `#96B894` 專注、杏 `#DDB58C` 休息、灰 `#414541` 已過時間）。參考 Time Timer MOD 操作概念（見 `docs/RIGHTS.md`），介面維持實體桌鐘感，新增功能前須先確認。
- **計時規則**：專注與休息各 1–60 分鐘（預設 25 / 5）。專注固定每圈 60 分鐘（每分鐘 6°）；休息為由右向左縮短的暖杏色橫條。暫停點數字可改本段剩餘分秒（00:01 至「60 分鐘 − 已經過時間」），保留已累積時間、今日累計與下輪預設，儲存後維持暫停。專注結束自動進入休息，休息結束等待手動開始。
- **防誤觸與選字**：開始／暫停／繼續同位置；計時中 4.5 秒自動隱藏控制項、輕觸喚回；暫停後長按結束鍵 1.2 秒防誤觸；一般文字與讀數自由選取，僅 `#ring`、`#mainAction`、`#finish` 局部停用選取避免誤操作。
- **今日累計與隱私**：以本機時鐘推算，含已進行部分、不含暫停與休息，跨午夜只計當天交集。無帳號、無跨裝置同步、無法限制其他 App；更改系統時間會影響結果。
- **音訊與保活**：僅以本機 Web Audio 即時合成雨聲、咖啡廳、海浪與可關閉的結束音，試聽 5 秒，無外部音檔、無靜音音訊保活（R020 符合）。支援時請求螢幕 Wake Lock。
- **捷徑評估**：單功能首頁即直達，僅支援 `?lang=` 語系參數且不自動開始；無 Siri `.shortcut` 檔或外部 API（R035／R038 不適用）。

## 檔案分工、資料保存、更新與統計

- `index.html`、`style.css`、`app.js`、`locales.js`：介面、計時、Web Audio 與 18 語系（含 `tools/directory-names.json` 18 個在地名稱）。
- `site.js`、`sw.js`、`download.js`、`versions.js`：R037 清單入口辨識（`from=webApps`）、瀏覽器與安裝版快取隔離（安裝版僅於「？」手動更新且執行中／暫停不重載）、單檔下載與歷史版本載入。
- `localStorage`：`focus-clock.session`、`focus-clock.language`（僅存當前來源與裝置）。
- `offline.html`：由 `tools/offline.mjs` 建置，固定版本、不含統計與個人資料，保留 R042 `#moreApps` 連結。
- 統計：GoatCounter 僅在正式站固定路徑 `/focus-clock/` 記數，排除參數、預覽、離線與下載檔。

## 本機預覽、測試與發布指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

- 確認 `git rev-parse --show-toplevel` 為 `focus-clock` 後執行。獲准存檔並發布後才在乾淨的 `main` 依共用流程發布（沿用已預覽版號不再加一），並核對 `origin/main`、Pages 部署、`version.js`、`offline.html`、公開目錄 `webApps` 與 Local 清單。

## 驗證結果（2026-12-25，v003 本機）

- **自動化單元測試**：`node --test tools/verify.mjs` **30/30 通過**（含 R042、R045 單一連結白名單與 R053 分享按鈕結構／18 語系測試）。
- **無頭 Edge CDP 煙霧測試**：`1280x800`、`390x844`、`320x568` 與阿拉伯文 RTL「？」對話框無水平溢位；驗證 `#shareApp` 位於「？」頂端（高 48px）、點擊觸發複製與狀態提示、關閉對話框清空提示，且 `offline.html`（`file://`）同步具備 `v003 by TaiOne`、`#shareApp` 與 `#moreApps`；`console.error`: 0、`pageerror`: 0、失敗請求: 0。

## 待追蹤與實機待測

- **待追蹤**：R045（#2717）／R078（#2750）待 `webapp-kit` 範本定案後對齊；若終端直連 `peterkuo.github.io:443` 逾時導致 `webApps` 公開目錄待補同步，待網路恢復後於 `webapp-kit` 補跑 `node tools/publish-app.mjs focus-clock --sync`。
- **實機與外部後台待測**：iPhone／iPad Safari 與 Android Chrome 實機安裝名稱、頂端清晰度與手勢區、螢幕鍵盤遮擋與捲動、原生系統分享選單（`navigator.share`）、分割畫面、握持舒適度、實際聽音與音質、鎖屏提醒、長時間常亮、觸控長按選字貼上；GoatCounter 後台收件與 Search Console 驗證／索引狀態。
