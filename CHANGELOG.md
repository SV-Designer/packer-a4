# Changelog

## [0.2.0] - 2026-12-26

### Added
- 做圖改成自動填網站 [Packer maker](https://sv-designer.github.io/packermaker/)：Claude 把信件的圖文填進去、出圖、存製作檔。為什麼改：Figma MCP 有呼叫額度，調幾次就用完；網站不耗額度，自己也能接著調。
- 初稿好了自動開一個視窗、匯入製作檔，直接看、直接改，不用自己找檔案匯入。
- 名稱太長會自動縮小，不會卡住出不了圖。

### Changed
- Figma 套版改成備用，說「用 Figma 做」才走，步驟搬到 `references/figma-flow.md`；`FIGMA_FILE_KEY` 變成選填。
- Notion 的 `claude.ai Notion`、`notion` 兩種連線，任一條接上就能開卡。
- 裁完藝人照要逐張放大檢查頭頂和下巴：縮圖看不出下巴被切到。

### Fixed
- 信裡的主題是粗體時，會抓成帶星號的字（例 `*春季*`）；現在會去掉星號。

### 升級要做的事
- 裝 Node.js 22 以上，跑一次 `npx -y playwright install chromium`（見 README〈做圖要裝的〉）。

## [0.1.1] - 2026-11-21

### Changed
- skill 名稱拿掉 `claude-` 前綴，名字更短、跟其他 skill 一致。

### Fixed
- `.gitignore` 加擋 `/CLAUDE.md`：維護筆記只給本機用，避免不小心收進版控。

## v0.1.0 — 2026-09-30

首次公開發布（去識別化版）。

- 店面 A4 宣傳物每季套版全流程 skill：讀需求信（貼上優先，也可 Gmail 抓信）→ Notion 開需求卡（選配）→ 素材下載 → Figma 套版換圖換字換色 → 輸出 4x JPG
- 人在環中停點：沒附信時停下請貼信、套版完成後停下等使用者確認配色
- 內含 4 支可直接執行的機械化流程腳本：信件解析、素材下載配對、人像裁切、配色檢查
- 公司內部真值（絕對路徑、Figma fileKey、Notion data_source_id、素材主機）已全部替換為環境變數，安裝方式見 README
