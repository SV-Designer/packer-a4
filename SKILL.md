---
name: packer-a4
description: >
  好丘（Good Cho's）店面 A4 宣傳物每季套版全流程：讀需求信（使用者貼上優先，打「抓信」才用 Gmail）→ Notion 開卡（選配，
  首次使用時問；只填內文）→ Seafile 下載素材 → 在網站 Packer maker 填 4 組藝人照／封面／文字＋配色 →
  停下等使用者確認 → 4x JPG 進交付夾。觸發詞：「做好丘A4」。
  需要 Playwright 的 Chromium；Notion MCP、Gmail MCP 選配；使用者說「用 Figma 做」才改走 Figma（要 Figma MCP）。
---

# 做好丘A4

> 本 skill 是套版，不走「出 3 個設計變體」那類設計流程。

## 🔴 這是去識別化的公開版，安裝後要先設定

原始版本含公司內部真值（Figma 檔、Notion 資料庫、素材主機、路徑）。本版全部改讀環境變數，**第一次用之前**：

```bash
mkdir -p ~/.config/packer-a4
cat > ~/.config/packer-a4/env <<'EOF'
DELIVERY_DIR="<成品交付夾絕對路徑，例 ~/Documents/A4文宣>"
REFERENCE_DIR="<配色參考圖資料夾絕對路徑，沒有就留空，跳過取樣>"
FIGMA_FILE_KEY="<你的 Figma 檔 key，只有走 Figma 才需要，可留空>"
NOTION_DATA_SOURCE_ID="<你的 Notion 資料庫 data_source_id，不開卡可留空>"
SEAFILE_HOST="<你的素材主機網域，例 seafile.example.com；用別的素材服務就不會用到這個變數>"
USE_NOTION=true
EOF
```

`scripts/` 內的腳本都讀這個 env 檔，不用改程式碼。做圖要裝的東西見 README〈做圖要裝的〉。

變數：先 `set -a; source ~/.config/packer-a4/env; set +a`（要 export，`parse_mail.py` 才讀得到 `SEAFILE_HOST`）；`S=<本 skill 資料夾>/scripts`、`PY=/usr/bin/python3`（`crop_photo.py`／`palette_check.py` 要 Pillow，沒有就 `/usr/bin/python3 -m pip install --user pillow`）、`FK=$FIGMA_FILE_KEY`（只有走 Figma 才用）
env 其他鍵：`DELIVERY_DIR`（交付夾）、`REFERENCE_DIR`（配色參考圖）、`NOTION_DATA_SOURCE_ID`（Notion 需求資料庫）、`SEAFILE_HOST`（素材主機）、`USE_NOTION`
命名代號（`parse_mail.py` 產出）：`{批次}`＝`{製作日YYYYMMDD}-Q{季度}`（例 `20260929-Q4`），`{file_stem}`＝`{批次}_多國`，`{素材夾}`＝`asset_dir`＝`{年}Q{季}`（例 `2026Q4`）
素材位置：`W=$DELIVERY_DIR/素材暫存/{素材夾}`

**做圖預設用網站** https://sv-designer.github.io/packermaker/ 的「好丘A4」；使用者說「用 Figma 做」→ ③④⑤ 改讀 `${CLAUDE_SKILL_DIR}/references/figma-flow.md`，其餘照本檔。

## SOP

使用者主動喊「做好丘A4」 → ①檢查 MCP＋首次問交付檔存哪 → ②抓信＆開卡 → ③填網站做圖 → **④停下等使用者點頭** → ⑤輸出交付

**停點＝② 沒附信時的「請貼信」提示，和第 ④ 步**。其餘步驟只在「腳本退出碼 1／配不到檔／同名已存在」這類異常時才停下問。

### 測試模式（使用者說「測試」「重跑流程測試」時）
- `parse_mail.py` 一律加 `--test` → `batch`＝`{製作日}-Q{季}-測試`、`notion_title` 加 ` (測試)`，`file_stem`／素材暫存夾／交付夾全部跟著變 → **不會撞到正式批次**
- ⑤ 的「參考庫加一張」與「配色紀錄加一行」**跳過**
- 測完收尾：本機的 `$DELIVERY_DIR/素材暫存/{測試素材夾}`、交付夾 `{測試批次}` 直接 `mv` 到 `~/.Trash/`（同名加時間戳，救得回來、不用問）；Notion 測試卡**請使用者手動封存**
- `~/.config/packer-a4/env` 測完**保留**（使用者選的就是正式設定）

### ① 開工檢查：MCP（每次都查）＋交付位置／要不要開 Notion 卡（只有首次問）
**先讀 `~/.config/packer-a4/env`**：有這個檔就跳過下面的「首次問」，直接照 `USE_NOTION` 的值決定要不要查 Notion。
- 有 env 檔但**沒有 `USE_NOTION` 這個鍵** → 只問「要順便在 Notion 開需求卡嗎？（預設要）」這一題，答完補寫進 env，再往下

**首次（沒有這個 env 檔）** → **把使用者當第一次用的人**：先用 3–4 行白話說明這支 skill 會做哪幾步、哪裡會停下等他，再一次問兩件事：
1. 「交付檔要存哪？」
2. 「要順便在 Notion 開需求卡嗎？（只是存檔紀錄，不影響套版本身）預設要」
→ 都確認完：`mkdir -p ~/.config/packer-a4` 並寫入 `DELIVERY_DIR="<路徑>"`、`USE_NOTION=true|false`（其餘鍵見上方「變數」，值問使用者），再 `mkdir -p` 交付資料夾

**有 env 檔但 `DELIVERY_DIR`／`REFERENCE_DIR` 資料夾不存在** → 停下問使用者（可能搬走了），🚫 不要自己 mkdir 一個新的
- 使用者之後想改主意（開卡/不開卡）→ 直接改這個 env 檔的 `USE_NOTION`，不用整支重跑

**MCP 檢查（每次都跑，第一個動作）**：`claude mcp list 2>/dev/null | grep -i -E 'gmail|notion|figma'`
- `plugin:figma:figma` 只有使用者說「用 Figma 做」才檢查
- `USE_NOTION=true` 時才連帶檢查 Notion（開卡）：`claude.ai Notion` 或 `notion`，任一條 `✔ Connected` 就行；`USE_NOTION=false` 時**完全跳過 Notion 這行檢查**
- `claude.ai Gmail` 只有使用者回「抓信」時才需要 → 那時才檢查它
- 有任何一個必要項是 `⊘ Disabled` 或 `Needs authentication` → **停下，一次列出全部缺的**，附操作步驟：
  「在對話框輸入 `/mcp` → 選該項目 → 啟用（或登入）→ 回來打『繼續』」
- 🚫 不要做到一半才發現缺工具（Gmail 可能在專案層被停用，做到 ② 才卡住）

**交付位置**
- 讀 `~/.config/packer-a4/env` 的 `DELIVERY_DIR=`，直接用
- 交付檔最終路徑：`$DELIVERY_DIR/{批次}/{file_stem}@4x.jpg`

### ② 抓信＆開卡
**信件來源——貼信優先，沒貼才用 Gmail**
- **使用者喊「做好丘A4」時沒附信** → ①做完後停下，提示語照抄：

  > **下一步**：
  > 1. **請貼上這季的需求信內文**（從 Gmail 打開派歌的信 → 全選內文 → 複製貼上）
  >    要包含：死線、4 組藝人與作品、Seafile 素材連結。
  > 2. 手邊沒有信的話，打「**抓信**」我就去 Gmail 找最新一封。

- **A. 使用者有貼信**（喊「做好丘A4」時一起貼、或看到提示後貼）→ 原文照存 scratchpad 的 `mail.txt`（🚫 不改字、不刪行），跑腳本時加 `--pasted`
- **B. 使用者回「抓信」** → Gmail：`search_threads(query='subject:好丘 A4 宣傳物 newer_than:30d')` → 取最新 thread → `get_thread(threadId, messageFormat='PLAIN_TEXT')` → 第一封 `plaintextBody` 存 `mail.txt`
  - Gmail 沒接上或搜不到 → 請使用者直接把需求信內文複製貼上（＝改走 A），不用去開 `/mcp`
- `$PY $S/parse_mail.py <mail.txt> [--test] [--pasted]` 取得 `batch`
  → `mkdir -p $W`、把 mail.txt 移進去 → 再跑一次（旗標同上）加 `--order $W/順序.txt`
  - 退出碼 1 ＝ 有欄位抓不到 → 停下給使用者看，🚫 不要自己補
- 在對話列一行摘要（4 組藝人／作品、死線、需求負責人），**不停**，直接往下做
- Notion（**只有 `USE_NOTION=true` 才做這段；`false` 就整段跳過，直接進③**）：
  - `notion-search(query='好丘A4文宣', data_source_url='collection://$NOTION_DATA_SOURCE_ID')` → 同名卡已存在就停下問
  - `notion-create-pages(parent={data_source_id:$NOTION_DATA_SOURCE_ID}, pages=[{properties:{Name:<notion_title，例 Packer_好丘A4文宣Q4>}, icon:'🐦', content:<骨架，見下方〈規則〉Notion 卡>}])`
  - 內文「預期交稿：」填 `deadline`（`YYYY-MM-DD`，不是無連字號的 `delivery_date`）
  - 內文「主題：」只填 `theme_short`（例 `冬季`），🚫 不貼整句需求；`theme_short` 為 null（腳本會印 [!]）→ 停下問使用者主題
  - 🚫 不寫「配色：」這行（色值只留在製作檔與配色紀錄）
  - 🚫 properties 只帶 Name；回報卡片連結，提醒使用者欄位手動填

### ③ 填網站做圖
**素材**
- `/bin/bash $S/fetch_assets.sh {素材夾} {seafile_token} $W/順序.txt`（素材夾已有 `輸出/` 會拒跑＝防覆蓋正式批次）
- 4 張 `_上傳用/{n}_photo.jpg` 拼成一張縮圖用 Read 看：臉在上 1/3 的 → `$PY $S/crop_photo.py <圖> <top>`，job 改用 `_crop.jpg`；裁完把 `_crop.jpg` 逐張放大看：頭頂、下巴都要留邊，貼到邊就再調 `top`（縮圖看不出下巴被切）
- `$PY $S/palette_check.py covers $W/_上傳用` → 記下封面主色相

**配色**（規則見下方〈規則〉配色）
- 參考：看本機 `$REFERENCE_DIR`（程式取樣；沒設就跳過）
- 外底色依當季主題；4 個 `Context` 色互不相同、依外底色搭配、避開封面主色相
- 寫入前 `$PY $S/palette_check.py check <底> <塊1..4>` 驗（退出碼 1＝有重複色；印出白字對比 <3.0 的警告也要換色）
- 只做**一組**，填進下面 job 的 `bg`／`color`（使用者會自己手調）

**填網站**：寫 `$W/packermaker_job.json`（路徑都用絕對路徑；`rows` 照信件順序 4 組）
```json
{"url":"https://sv-designer.github.io/packermaker/","out":"<$W>/初稿.zip","bg":"#……",
 "rows":[{"photo":"…/1_photo_crop.jpg","cover":"…/1_cover.jpg","name":"藝人","song":"專輯《作品》","color":"#……"}]}
```
`node ${CLAUDE_SKILL_DIR}/scripts/packermaker_run.cjs ${CLAUDE_SKILL_DIR}/scripts/packermaker_fill.js $W/packermaker_job.json`
- 名稱太長網站會自動縮小、不擋；`notes` 出現「印出來會很小」→ 停點時講是哪一組（`3-song`＝第 4 組作品名，從 0 算），🚫 不自己改字
- `[!] 網站沒有出圖` ＝缺圖或必填沒填 → 補齊再跑
- `輸出已存在` → 舊 zip 先 `mv` 到 `~/.Trash/`（加時間戳）再跑
- 解壓（`mkdir -p $W/輸出` → `ditto -xk`）到 `$W/輸出/`：JPG 改名 `{file_stem}@4x.jpg`、`.pka4` 改名 `{file_stem}.pka4`（網站檔名的季度是用「下個月」推的，一律以 `parse_mail.py` 的批次為準）
- `sips` 驗 2380×3368，再用 Read 看圖：人對、字對、臉沒被切

### ④ 停點：等使用者點頭
先開視窗並匯入製作檔（每次初稿好就直接開給使用者看，不用問；跑完印出的 `fields` 要是這季 4 組）：
`node ${CLAUDE_SKILL_DIR}/scripts/packermaker_open.cjs "$W/輸出/{file_stem}.pka4"`

再照這個寫（測試模式的「交付夾」講成「測試用的交付夾」）：

> **下一步**：初稿好了，視窗已經幫你開好（`Google Chrome for Testing`），圖文都匯入了。
> 1. 看稿，沒問題 → 回「OK」，我放進交付夾
> 2. 想改 → 直接在視窗裡調，按「出圖＋存檔」，回「調好了」，我去拿新檔（沒存檔就關視窗，修改會不見）
>
> **要你留意的**
> - （有事才寫，沒有就整段拿掉。例：第 4 組作品名比較長，網站自動縮小了）
>
> | 位置 | 色值 |
> |---|---|
> | 外底（{主題}） | `#……` |
> | 1 {藝人}（4 組各一列） | `#……` |
>
> 初稿圖：`<JPG 完整路徑>`

- 腳本印 `[!]`（視窗沒開成）→ 最多重跑一次；還是不行就把第 2 點改成：「想改 → 開 https://sv-designer.github.io/packermaker/ ，先切到『好丘A4』再按『匯入舊檔』，選 `<.pka4 完整路徑>`，調完按『出圖＋存檔』，回『調好了』」，並拿掉「視窗已經幫你開好」
- 視窗留給使用者，🚫 不自己關
- 回 OK 之前**不進交付夾**
- 使用者說「調好了」→ 用他給的 zip；沒給路徑就找 `~/Downloads` 裡**比初稿新**的最新一份 `*_多國*.zip`，並說用的是哪一份；找不到 → 請他按「出圖＋存檔」，🚫 不拿舊檔充數 → `$W/輸出/` 舊檔先 `mv` 到 `~/.Trash/`，再照③解壓改名、驗尺寸
- 定稿色值讀 `.pka4`（JSON）的 `bg` 與 `rows[].color`；是 `null`（網站自動）→ 從 JPG 色塊取樣。色值不寫回 Notion，只記在對話回報與配色紀錄

### ⑤ 輸出交付
- `mkdir $DELIVERY_DIR/{批次}`（**已存在就停下問**，不覆蓋）→ cp → `shasum` 比對
- `$REFERENCE_DIR` 有設定 → 參考庫加一張：`sips -Z 1190 <交付檔> --out $REFERENCE_DIR/{file_stem}.jpg`（已存在就跳過）
- 回報第一行「**下一步**：」＋編號條列：1. 上傳 Seafile 並把連結貼回 Notion 2. Notion 欄位手動填（`USE_NOTION=false` 時第 1 項只留上傳 Seafile、刪第 2 項）；條列後附交付絕對路徑
- 配色紀錄加一行：`$DELIVERY_DIR/配色紀錄.md`（批次｜季節主題｜外底｜4 個 Context 色｜備註；用④讀到的定稿色值）


## 規則

**版面**
- 4 組照信件順序；1、3 組圖左字右，2、4 組字左圖右；版面、字型、固定素材由網站決定，不在這裡調
- 藝人名、作品名超過寬度 170 會自動縮小

**讀信**
- 抓信時 `get_thread` 讀整串；需求負責人＝轉寄內文的「寄件者：」，不是 thread 第一封的轉寄人
- 藝人名／作品逐字照信；簡體名保留簡體不轉繁
- 信中「專輯 《」多餘空格 → 設計稿去掉；Notion 卡照信原文

**Notion 卡**
- 卡名 `Packer_好丘A4文宣Q{季}`（`notion_title`）；properties 只帶 `Name`，其餘欄位（訂單狀態／開卡單位＝派歌／急迫性／死線／需求負責人／配送員）使用者手動填
- 內文骨架：`- 需求敘述：` `- 素材：<Seafile連結>` `- 預期交稿：<deadline>` `- 主題：<theme_short>` ＋ `### 音樂人資訊` 4 行 `- 藝人：作品`

**素材**
- Seafile 檔名慣例：`{藝人}_藝人照片.{jpg|png}`、`{藝人}_{作品}_專輯封面.jpg`
- 網站只會置中裁 → 每張藝人照先看臉的位置，臉在上 1/3 的先 `crop_photo.py` 裁再填進網站

**配色**
- 4 個 `Context` 色（＝網站的「色塊顏色」）互不相同、依外底色搭配、避開封面主色相
- 風格＝過往範例：外底明亮／中飽和（S 30–78、V 52–100）；資訊塊灰調（S 10–55、V 35–80）、色相分散；白字對比 ≥3.0 放行
- 季節：秋季＝陶土底；冬季＝**藍色系底、資訊塊避藍**；春季＝黃綠底；其他季節沒慣例 → 提案前先問使用者心中的季節色。過往定稿色值見 `$DELIVERY_DIR/配色紀錄.md`
- 只套**一組**（使用者會自己手調），不做比稿、不反覆微調

**輸出**
- **只交 4x JPG**（2380×3368、RGB、quality 100）；🚫 不做出血、1x、300dpi CMYK、PDF
- `{批次}`＝開工當天 `YYYYMMDD`＋`-Q{季}`；交付檔＝`{批次}_多國@4x.jpg`
- 信中死線只用於 Notion「預期交稿」，不用於命名

**坑**
- 信件格式若變 → `parse_mail.py` 退出碼 1，停下給使用者看，再修腳本 regex
- 本機 shell 是 zsh：管線退出碼用 `${pipestatus[1]}`；`.sh` 一律 `/bin/bash` 跑

## 完成標準
- 4 組順序、文字逐字對信；照片／封面對應正確；臉沒被切
- 4 個 Context 底色互不相同，外底色符合當季主題且經使用者拍板
- 交付夾只有 1 張 `@4x.jpg`、2380×3368
- 已提醒使用者上傳 Seafile＋回填 Notion

## 卡關規則
同一步驟卡兩次就停下回報，附失敗原文，不要硬試第三次。
