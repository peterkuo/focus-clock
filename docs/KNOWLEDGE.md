# focus-clock 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `focus-clock` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- （待追蹤）**R045 提案（#2717）與 R078 提案（#2750）**：本機 `tools/history.mjs` 與 `tools/verify.mjs` 已採無 `/g` 精準白名單放行單一 R042 `#moreApps` 連結（`https://peterkuo.github.io/webApps/`），並已於 2026-12-25 送出 R078 提案建議將 R042 結構、18 語系標準譯文與單次白名單內建至 `webapp-kit/template`。

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 定案索引 keep-focus-clock

**專注與休息的讀時**　純黑、暖白數字，圓環厚度 16%。每圈固定 60 分鐘，單輪 1～60 分鐘，休息改用由右往左縮短的暖杏色橫條。

回測方式　對照 1、30、60 分鐘弧長，測暫停、恢復、休息與今日累計。

依據為本層原有決議與交接。歷史對照 v001（357296104e640ab776865e1c6ec9ecfce207e060），僅作相關行為參考。v005 核對。回測方式是驗證建議，不能推定真人核准整版。

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 打造一款安靜、無帳號、開箱即用且離線可存的實體桌鐘感專注計時器，支援手機、平板與桌面，用最低干擾陪人完成每一段專注與休息。

### 🏛️ 不可動憲法原則
- **實體桌鐘極簡感與 B 自然沉靜配色**：手機與平板優先、兼顧桌面。純黑背景、暖白數字（`#F2EFE6`）、16% 厚圓環、綠（`#96B894`）專注、杏（`#DDB58C`）休息、灰（`#414541`）已過時間；主畫面保持低心智負擔，新增功能前須先確認必要性。
- **單輪 1–60 分鐘上限與今日專注保護**：專注固定每圈 60 分鐘（每分鐘 6°）；休息為由右向左縮短的暖杏色橫條。暫停修改本段剩餘時間時「已經過時間＋新剩餘時間」不得超過 60 分鐘；保留已累積時間、今日累計與下輪預設，儲存後維持暫停。
- **零無聲音訊保活、純本機資料**：禁止使用無聲或近乎靜音音訊防止休眠；僅以本機 Web Audio 即時合成雨聲、咖啡廳、海浪與結束音，無外部音檔、無麥克風、無帳號與同步。
- **更新與隱私隔離**：瀏覽器分頁與 `webApps` 清單入口（`from=webApps`）自動查版；主畫面獨立安裝版僅於「？」手動更新且執行中／暫停不重載；離線單檔固定版本。GoatCounter 僅於正式站固定路徑 `/focus-clock/` 統計，排除參數、預覽與離線版。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-21`：「介面維持實體桌鐘感，新增功能前先確認必要性。」（專案規則確立）
- `2026-12-21`：「專注鐘優先手機和平板，兼顧桌面。純黑、暖白數字、16% 直徑的圓環，B 配色（暖白 #F2EFE6、綠 #96B894、杏 #DDB58C、灰 #414541）。」「禁止使用無聲音訊保活。僅以本機 Web Audio 產生環境音。」（專案規則確立）
- `2026-12-25`：授權以專家判斷直接補齊 R053（「？」頂端 `#shareApp`＋18 語系）與 R2 規範升級／UI 打磨；不影響既有核心流程的修錯與穩健性調整可直接處理。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、取捨代價與未來選項。

- `2026-12-25`｜鎖屏、靜音與音訊限制｜瀏覽器不允許網頁阻擋其他 App，鎖屏／背景分頁／靜音時可能聽不到 Web Audio 提示音，重新載入後也需互動才能啟用音訊；Screen Wake Lock 可能被系統拒絕。刻意禁用「無聲音訊保活」，代價是無法保證鎖屏背景持續發聲，但省電且符合平台規範。
- `2026-12-25`｜本機時鐘與儲存限制｜今日累計依裝置系統時間推算（調整系統時間會改變結果）；`localStorage` 僅存目前裝置與來源，無跨裝置同步，無痕模式、`file://` 離線檔或清除網站資料後紀錄可能遺失或無法持久。
- `2026-12-25`｜雙快取更新架構｜瀏覽器分頁每次開啟自動檢查新版；主畫面獨立安裝版（standalone）為防使用中突然重載遺失計時，僅於「？」手動更新且執行中／暫停不重載。代價是需維護兩套快取與 `sw.js` 啟動辨識邏輯。
- `2026-12-25`｜歷史版本隔離與 CSP｜`history/vXXX.html` 透過 CSP（`default-src 'none'`）封鎖外連並將 `localStorage` 前綴隔離為 `archive:focus-clock:vXXX:`；目前只允許 `localStorage.getItem/setItem/removeItem`，且只有單一 R042 `#moreApps` 連結被白名單放行。
- `2026-12-25`｜`offline.html` 禁用 `location.reload`｜靜態檢查刻意禁止 `offline.html` 出現 `location.reload` 以防自動重載；全域錯誤逃生出口因此改用使用者主動點擊觸發的 `history.go(0)` 與 `localStorage.removeItem`，同時相容線上版、離線單檔與歷史封存版。
- `2026-12-25`｜瀏覽統計範圍｜GoatCounter 僅在 `https://peterkuo.github.io/focus-clock/` 線上可見時送出固定路徑 `/focus-clock/` 請求，不含參數與使用者操作；本機預覽、離線與下載檔皆不記數。後台收件與 Search Console 狀態仍需真人另行確認。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-25`｜R2 規範全面升級（`v004`）｜對齊 `webapp-kit` `d6540e5`：四層知識庫、`localStorage` `schemaVersion: 1` 安全遷移與型別防禦、全域 `error`／`unhandledrejection` 逃生出口（`#errorBar`＋18 語系＋`history.go(0)`）、共用 CSS Tokens（`--bg`/`--surface`/`--ink`/`--accent`/`--line`/`--radius`/`--tap-min`）、`prefers-reduced-motion: reduce`、Open Graph（`og:url`/`og:image` 放在 `web:head` 內保持離線檔純淨）、`?` 快捷鍵與對話框背景點擊關閉（限 Help／Audio，防誤關設定表單）、GitHub Actions CI（`.github/workflows/verify.yml`＋`tools/smoke.mjs`）。
- `2026-12-25`｜R053 分享按鈕配置與無抖動 Toast（`v003`→`v004`）｜純個人即時工具，依 80/20 將 `#shareApp` 置於「？」頂端（不加主畫面按鈕），分享乾淨正式網址 `https://peterkuo.github.io/focus-clock/`，採 Web Share API → Clipboard API → `execCommand('copy')` → 可選取網址降級；`v004` 將複製成功提示改為 `<dialog>` 內頂層 `position: fixed` Toast 膠囊（不擠動版面、1.8 秒自動淡出），失敗降級仍留行內可選取網址。
- `2026-12-22`｜單輪上限收斂為 60 分並採 B 配色｜配合單圈 60 分鐘直覺刻度移除第二圈；`loadState()` 自動將舊預覽超限資料縮短，保留今日累計與音效偏好。
- `2026-12-21`｜控制項互動、防誤觸與選字邊界｜開始／暫停／繼續同位置；計時 4.5 秒自動隱藏控制項、輕觸喚回；暫停後長按結束 1.2 秒防誤觸；專注結束自動休息，休息結束待手動開始；僅 `#ring`、`#mainAction`、`#finish` 局部停用 `user-select`。
- `2026-12-22`｜捷徑評估結論｜單功能首頁直達，僅支援 `?lang=` 語系參數且不自動開始；不提供 Siri `.shortcut` 檔或外部 API（R035／R038 不適用）。

### 踩坑與解法（防重踩）
- `2026-12-25`｜`tools/smoke.mjs` 不可匯入 `tools/preview.mjs`｜`focus-clock/tools/preview.mjs` 頂層會立即執行 `preparePreview()`，若被匯入會改動 `version.js`／`offline.html`；因此 `tools/smoke.mjs` 內建獨立靜態白名單 regex。
- `2026-12-25`｜`<dialog>` 內固定 Toast 才不被遮罩蓋住｜瀏覽器 top layer 中，位於 `<dialog>` 外的 `position: fixed` 元素會落在 `::backdrop` 後方；將 `#shareStatus.toast` 保留在 Help `<dialog>` 內並設 `position: fixed` 可確保浮在對話框最上層且零版面位移。
- `2026-12-25`｜R042 單一清單連結與離線／封存檢查衝突｜`tools/history.mjs` 與 `tools/verify.mjs` 以無 `/g` 精準正規式僅豁免一次指向 `https://peterkuo.github.io/webApps/` 的 `#moreApps` 標籤，其餘外部 `href`/`src` 或重複連結仍拒絕。
- `2026-12-21`｜計時動畫休眠漂移與次秒精度｜休眠可能暫停 Web Animations 時間軸，`paintProgress()` 檢查 `drift > 250ms`（`v004` 加強 `effect` 與 `currentTime` 空值防護）並以 `Date.now()` 為唯一權威；`adjustRemaining()` 僅於顯示秒數實際改變時才更新 `s.left` 與 `s.length`。

## 📥 第四層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題、收尾或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

- `2026-12-25`｜v004 R2 規範升級、UI 打磨與 CI 上線｜封存 `v003`（`df9a783`）至 `history/v003.html`；升級四層知識庫、`schemaVersion: 1`、全域逃生出口、共用 CSS Tokens、`prefers-reduced-motion`、OG 標籤、`?` 快捷鍵、1.8s 無位移 Toast、暗色對話框捲軸、`.github/workflows/verify.yml`＋`tools/smoke.mjs`。`webApps` 公開目錄待協調者統一批次同步。


## 領域與參考關係

```knowledge-links
{"app":"focus-clock","domain":"專注計時","families":["docs/KNOWLEDGE-TIMER-RHYTHM.md"],"links":[]}
```
