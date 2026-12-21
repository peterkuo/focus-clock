# 專注鐘 v001 交接

## 進度與決定（2026-12-21）

- 專注鐘 Focus Clock，已獲本次實作、Git、GH 同意。首次公開發行 v001，peterkuo/focus-clock，main 根目錄。正式入口 https://peterkuo.github.io/focus-clock/ 。靜態頁面、各語系連結與 sitemap.xml 已備妥。線上狀態以 Pages 部署及驗收紀錄為準。
- 使用者選擇手機、平板優先，桌面也能用。參考 Time Timer MOD 的剩餘色塊及安靜運作（原廠連結見 RIGHTS.md），保留圓形時間感。使用者定案 C 款 16% 厚圓環、暖白數字、純黑背景、綠色專注、暖杏休息、深灰已過時間。手持設定、放桌遠看。低頻音效和節奏分列主鍵兩側，開始、暫停及繼續同位置，長按結束防誤觸。計時時控制項隱藏，輕觸喚回。沉浸時版本與工具列一同暫隱。
- 可設定各 1–99 分鐘，預設 25/5。觸控轉動相對角度每 6 度加減一分鐘，也能點數字編輯，計時中僅調整下個階段起的長度。專注結束自動進入休息，休息結束等待使用者開始。刻度與暫停修改見文末。
- 依原需求記今日專注、含已進行的部分，不含暫停和休息。以本機時鐘推算，重開按原截止時間結算，跨午夜僅取與今天交集。改系統時間會影響結果。未偵測是否實際讀書。無法限制其他 App。無共用規範修訂。

## 程式、版本和資料

- index.html、style.css、app.js 負責介面、計時及 Web Audio。音訊為合成雨聲、海浪、咖啡廳和可關閉的結束音，無外部檔、無靜音保活。自動隱藏 4.5 秒、長按 1.2 秒、試聽 5 秒。支援時請求螢幕 Wake Lock，休眠、切 App 可能影響聲音，重開後要觸碰才可恢復播放。區網 HTTP 不保證 Wake Lock 或 Service Worker。
- localStorage 的 focus-clock.session、focus-clock.language 僅保存於當前來源與瀏覽器。無跨裝置同步。locales.js 和 tools/directory-names.json 包含 18 語言。icons/ 為 tools/icons.mjs 產生。授權見 LICENSE 與 docs/RIGHTS.md。
- site.js、sw.js 控制瀏覽器與獨立安裝版的快取、查版隔離。一般分頁開啟時查版，安裝版在問號手動更新。執行中和暫停時不重載。history/index.json 首版空清單，正式發布前依共用規範封存前一版。offline.html 由 tools/offline.mjs 建置，固定版本、不含個人資料或統計。
- 在專案目錄執行 node tools/prepare-preview.mjs、node --test tools/verify.mjs、node tools/preview.mjs 45262。本機預覽及離線均使用 v001。共用清單已登記 Local，顯示 v001；每次發布另須同步 webApps 與本機清單，查核兩站的版本與部署紀錄。已檢查 .gitignore，coverage/ 為忽略的本機測試檔和畫面。

## 驗證與後續

- Node.js 24 的 25 項測試通過，含重開、跨日、延遲切換、提前結束、快取更新隔離、舊版封存、語言、下載及統計模擬。
- Windows 無頭 Edge 模擬，18 語言 × 16 組視窗尺寸檢查主要操作與讀數邊界。iPhone、iPad、Android 手機及平板等尺寸，含直橫向、桌面與窄視窗。另驗證觸控開關、滑鼠轉 90 度增加 15 分、鍵盤調整、表單範圍與縮小視窗輸入、全螢幕、沉浸喚回、暫停/長按、重開續計。加速模擬 1/1 分鐘切換，專注只計 60000 毫秒。合成音以 Web Audio 播放狀態查核，未實際聽音。畫面及 QR 留在本機 coverage/。
- Edge 查核語言自動回退、網址覆寫、手動重載、18 語系 manifest 及 Apple 標題，模擬 standalone 手動查版與斷網重開、一般頁離線重開、歷史空清單、問號下載與 Ctrl+S 單檔，獨立離線環境計時並切語言。模擬與實機分開。尚未驗證真機安裝名稱、Safari 與實體 Android、頂部與手勢區、螢幕鍵盤、分割畫面、握持、音質、鎖屏、續航與長時間常亮。
## 2026-12-22 首發 v001

- 採用 B 自然沉靜配色（#F2EFE6、#96B894、#DDB58C、#414541、純黑），包含主畫面圖示。專注固定一圈 60 分，每分鐘 6°；休息以本段總長為滿格。專注和休息各 1–60 分鐘，移除第二圈。暫停點數字可改本段剩餘分秒，畫面標示上限。已經過時間加新倒數總計不可超過一小時，今日累計不受單輪限制。舊預覽超限時縮短預設和未用時間，不清空今日累計。
- 依 webapp-kit 18a3b25 同步規範。R034 說明按主題分段、標題加粗。允許選取一般文字與讀數，旋轉圓環及開始、長按結束鍵為防觸控誤選局部例外。R037 從 webApps 進入使用瀏覽器更新，清除來源參數，工具安裝版仍手動更新。
- 捷徑評估。單功能首頁即直達，支援 ?lang=zh-TW 等語系，沿用機內節奏，不透過網址傳遞個人狀態或自動開始。iPhone、iPad 用 Safari 分享加入主畫面，Android 用 Chrome 安裝後點圖示。此次範圍不新增啟動設定選單、分享設定網址、Siri 檔或外部 API，R035/R038 無檔案交付。語音啟動、觸控長按選字、實際貼上仍待實機。
- 本次 Node 測試 28 項通過（含本機偏好遷移、調整上限、色碼、18 語系與查版）。內建瀏覽器驗證清單參數清除、專注和休息 61 分均拒絕。前述舊版模擬不代表本次實機結果。GoatCounter 已測模擬請求，後台和 Search Console 驗證、網站地圖提交與索引未確認。
- 首次提交後才能登記專屬收件及基準；由共用庫查 dispatch inbox 與 audit report。每次發行用 git rev-parse HEAD、git ls-remote origin refs/heads/main、gh api repos/peterkuo/focus-clock/pages、正式站 version.js 與 offline.html 核對。公開目錄見 https://peterkuo.github.io/webApps/ 。後續發布流程見 README。
