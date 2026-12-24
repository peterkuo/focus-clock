# 專注鐘（focus-clock）交接

## 目前狀態（2026-12-25）

- **已發布正式版**：`v001`（`origin/main` `3572961`，`peterkuo/focus-clock`，`main` 根目錄，https://peterkuo.github.io/focus-clock/ ）。已同步公開目錄 `webApps`（v075 `c3f80c9`）與 Local 清單；`history/index.json` 為首版空清單 `[]`。
- **本版發布範圍（v002，已獲使用者授權 `git & gh`）**：
  1. **R042 署名與公開清單連結**：頁首改為不可點擊、可選取的純文字 `v002 by TaiOne`（`dir="ltr"`，`by TaiOne` 淡灰 `#81847f` 對比純黑約 5.4:1，不寫入 `version.js`）；「？」說明底部補齊 18 語系 `#moreApps` 原生外開連結（`https://peterkuo.github.io/webApps/`，`target="_blank" rel="noopener noreferrer"`，含另開分頁 `aria-label`，觸控高 ≥ 44px），同步打包進 `offline.html`。
  2. **R045／R078 單一連結白名單**：`tools/history.mjs` 與 `tools/verify.mjs` 採無 `/g` 精準白名單放行單一 R042 `#moreApps` 連結，仍嚴格拒絕重複連結、竄改網址與其他外部 `href`/`src`。
  3. **專案知識庫**：新增 `docs/KNOWLEDGE.md`（三層位階，精簡記錄本專案決策與踩坑）。
  4. **已送出共通規範提案**：`R078`（回條 `id: 2750`，`focus-clock-6a4cfea0-r042-template-18langs`）建議 `webapp-kit/template` 內建 R042 結構、18 語系標準 `moreApps`/`moreAppsLabel` 譯文與無 `/g` 單次白名單。
- **未動項（留待討論）**：R053 分享按鈕（建議放「？」說明頁頂端，詳見下方待討論）；`docs/WEBAPP-RULES.md` 規則快照有新版（待後續需要時同步）。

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

## 驗證結果（2026-12-25，v002 本機）

- **自動化單元測試**：`node --test tools/verify.mjs` **29/29 通過**（含新增 R042 結構／18 語系文案與 R045 單一連結白名單拒擋測試）。
- **靜態與無頭 Edge 煙霧測試**：JS 語法全過、`index.html` 56 個 `id` 無重複、33 個連結／資源無壞鏈或漏檔、`sitemap.xml` 19 筆。Edge CDP 驗證：
  - `1280x800`、`390x844`、`320x568`、`844x390` 均無水平溢位，頁首無重疊溢位，主按鍵／數字／「？」可見，`v002 by TaiOne` 單行（18px）、純文字可選取、不可點擊。
  - 核心互動（初始 25:00 → 設 15/3 → 開始 → 暫停 → 調 60:01／00:00 被拒 → 調 10:30 → 切繁中 → 音訊視窗 → 重整還原 `localStorage` → 「？」與空歷史清單）全過。
  - 18 語系 ×（`390x844` 與 `320x568`）＋「？」對話框無水平溢位且含 `TaiOne` 連結。
  - `offline.html`（`file://`）正常載入，保留 `v002 by TaiOne` 與 `#moreApps` 連結，無溢位。
  - `console.error`: 0、`pageerror`: 0、失敗請求: 0。

## 待討論與實機待測

- **待討論（未改動程式）**：
  - **R053 分享按鈕**：本專案屬純個人即時工具（無帶參數設定分享流程），建議將分享鍵放在「？」說明頁頂端顯眼處、不增加主畫面按鈕。
  - **R045（提案 #2717）／R078（提案 #2750）**：追蹤 `webapp-kit` 範本定案後對齊白名單與 18 語系標準譯文。
  - **`docs/WEBAPP-RULES.md`**：`check.mjs` 提示共用規範有新快照，可視需要同步。
- **實機與外部後台待測**：iPhone／iPad Safari 與 Android Chrome 實機安裝名稱、頂端清晰度與手勢區、螢幕鍵盤遮擋與捲動、分割畫面、握持舒適度、實際聽音與音質、鎖屏提醒、長時間常亮、觸控長按選字貼上；GoatCounter 後台收件與 Search Console 驗證／索引狀態。
