# 備用：用 Figma 做（使用者說「用 Figma 做」才走）

> 取代③的填網站段、④、⑤的出圖段；讀信、開卡、素材、配色規則、交付夾仍照 SKILL.md。變數（`$W`、`$FK`、`{批次}`…）同 SKILL.md。

注意：**Figma MCP 有呼叫額度**（現行 SOP 一輪約 6 次）→ 能合併的 `use_figma` 合併；寫入與截圖不要同一輪並行發（會拍到舊畫面）。

開工先確認 `plugin:figma:figma` 為 `✔ Connected`。**Figma 額度用完**（`use_figma` 回 rate limit）→ 立刻停，回報做到哪一步＋已建立的 page／node id，不重試。測試模式的 Figma 測試 page 刪除前先問。

**Figma 結構**（改東西只碰這些）
- 模版＝你 Figma 檔裡的模版 frame（595×842，文字填佔位字），node id 用 `get_metadata` 現查，下面寫成 `<你的模版 node id>`。🚫 絕不直接改模版；**clone 來源固定用模版**（佔位字讓漏換一眼可見；用上季副本漏換會變成上季真藝人混過驗收）
- 工作頁：每季新開 page，名稱＝`{批次}`
- 外底色＝最外層 frame 自己的 fills；`BG_icon` 花紋是柔光 60% 會跟底色變，不用動
- `Artist_1~4`＝信件順序；`Img`（270×140）＝藝人照、`Context` 內 `Cover`（68×68）＝封面、`Title`＝藝人名、`Song`＝作品；1、3 組圖左字右，2、4 組字左圖右
- 白框 `BG_WH`、底部三語 desc、好丘 Logo、QR 泡泡不動
- 字型：Title＝Noto Sans TC Bold 11.15、Song＝Noto Sans TC Regular 10；寬度自動，換字後回傳寬度須 ≤170

**開新 page＋套版**（先載 `figma:figma-use` skill）——一次 `use_figma`：
```js
if (figma.root.children.some(p => p.name === '{批次}')) throw new Error('page {批次} 已存在');
const page = figma.createPage(); page.name = '{批次}';          // page 命名＝批次，例 20260929-Q4
await figma.setCurrentPageAsync(page);
const tpl = await figma.getNodeByIdAsync('<你的模版 node id>');   // 模版，🚫 本體不改
const c = tpl.clone(); page.appendChild(c); c.x = 0; c.y = 0; c.name = '{file_stem}';
await figma.loadFontAsync({family:'Noto Sans TC',style:'Bold'});
await figma.loadFontAsync({family:'Noto Sans TC',style:'Regular'});
const data = [[藝人1,作品1],…];                                   // 照 parse_mail 的 artists
const hex = h => ({r:parseInt(h.slice(1,3),16)/255,g:parseInt(h.slice(3,5),16)/255,b:parseInt(h.slice(5,7),16)/255});
const bg = '#……', blocks = ['#……','#……','#……','#……'];          // 見下方〈配色〉
c.fills = [{type:'SOLID', color:hex(bg)}];
const ids = {img:[],cover:[],w:[]};
for (let i=1;i<=4;i++){
  const a = c.findOne(n=>n.name===`Artist_${i}`);
  const ctx = a.children.find(k=>k.name!=='Img');                 // 不靠名稱，防誤改名
  ctx.fills = [{type:'SOLID', color:hex(blocks[i-1])}];
  const t = ctx.findOne(n=>n.name==='Title'), s = ctx.findOne(n=>n.name==='Song');
  t.characters = data[i-1][0]; s.characters = data[i-1][1];
  ids.img.push(a.children.find(k=>k.name==='Img').id);
  ids.cover.push(ctx.findOne(n=>n.name==='Cover').id);
  ids.w.push([t.width, s.width]);                                 // 須 ≤170
}
return {page:page.id, frame:c.id, ids};
```
- 換圖：`upload_assets(count=8, nodeIds=[img1,cover1,img2,cover2,…], scaleMode='FILL', currentPageId=<新 page id>)`
  → 逐一 `curl -F "file=@{n}_photo.jpg;type=image/jpeg" <submitUrl>`（順序＝nodeIds 順序）

換圖完成後截圖一次（`get_screenshot` 新框）。

### ④ 停點：等使用者點頭
回覆使用者（提示語照抄，放回覆第一行起）：

> **下一步**：
> 1. **製作完畢，請確認配色資訊無誤，可存打OK**

並附上：新 page 名、外底色與 4 個 Context 色值表、截圖。
- 使用者回 OK 之前**不輸出、不存檔**
- 使用者在 Figma 手調後回 OK → 用 `use_figma` 回讀定稿框的外底色與 4 個 Context 實際色值（以回讀為準）
- 色值不寫回 Notion；只記在對話回報與配色紀錄（見⑤）

### ⑤ 輸出交付
- `use_figma`：clone 定稿框 → `rescale(4)` → 名稱前綴 `_tmp_export_`，回傳 id（應為 2380×3368）
- `get_screenshot(nodeId=<tmp>, maxDimension=3368, contentsOnly=true)` → 立刻 curl 下載
- `sips -s format jpeg -s formatOptions 100 x.png --out $W/輸出/{file_stem}@4x.jpg`；`sips -g pixelWidth -g pixelHeight` 驗尺寸
- `use_figma` 刪 `_tmp_export_` clone
（接著照 SKILL.md ⑤ 的交付步驟）

## 坑
- `get_screenshot` 不會放大超過 1x → 一定走 clone＋`rescale(4)`
- Figma MCP 額度：舊 SOP 一輪約 25 次就用完、現行約 6 次；大半耗在調色來回
- 使用者可能誤觸改到圖層名（曾把 `Context` 改成「ç」）→ 找 Context 用「`Artist_n` 底下非 `Img` 的那層」
- 完成時 Figma 不能有 `_tmp_export_` 殘留
