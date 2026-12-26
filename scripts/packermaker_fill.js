async (page) => {
  // 把 JOB 填進 Packer maker「好丘A4」並下載 zip。JOB 由 packermaker_run.cjs 塞入。
  const JOB = __JOB__;
  const log = [], die = (m) => { throw new Error(m); };
  const onDialog = (d) => { log.push('dialog: ' + d.message()); d.accept().catch(() => {}); };
  page.on('dialog', onDialog);
  try {
    if (JOB.rows.length !== 4) die('好丘A4 要 4 組，現在 ' + JOB.rows.length);
    await page.goto(JOB.url, { waitUntil: 'networkidle' });
    await page.click('[data-site="a4"]');
    await page.click('#reset');                      // 只清這個自動瀏覽器裡的暫存
    for (let i = 0; i < 4; i++) {
      const r = JOB.rows[i], sec = `.a4-row[data-i="${i}"]`;
      for (const kind of ['photo', 'cover']) {
        await page.setInputFiles(`${sec} .a4-drop[data-kind="${kind}"] input`, r[kind]);
        await page.waitForSelector(`${sec} .a4-drop.has[data-kind="${kind}"]`, { timeout: 30000 });
      }
      await page.fill(`${sec} [data-a="name"]`, r.name);
      await page.fill(`${sec} [data-a="song"]`, r.song);
    }
    await page.waitForTimeout(2000);                 // 等自動暫存寫完，再把配色補進暫存
    const auto = await page.evaluate((job) => new Promise((ok, no) => {
      const q = indexedDB.open('packer-a4', 1); q.onerror = () => no(q.error);
      q.onsuccess = () => {
        const s = q.result.transaction('draft', 'readwrite').objectStore('draft'), g = s.get('last');
        g.onsuccess = () => {
          const o = g.result; if (!o) return no(new Error('沒有自動暫存'));
          const before = { bg: o.bg, sug: o.rows.map((r) => r.colors) };
          if (job.bg) o.bg = job.bg;
          o.rows.forEach((r, i) => { if (job.rows[i].color) r.color = job.rows[i].color; });
          const p = s.put(o, 'last'); p.onsuccess = () => { q.result.close(); ok(before); }; p.onerror = () => no(p.error);
        };
      };
    }), JOB);
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('[data-site="a4"]');
    await page.waitForFunction(() => document.querySelectorAll('#a4Rows .a4-drop.has').length === 8, null, { timeout: 30000 });
    await page.waitForTimeout(1500);
    const notes = await page.$$eval('#a4Rows .msg', (m) => m.map((x) => x.dataset.msg + ' ' + x.textContent).filter((t) => / ./.test(t)));
    const wait = page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
    await page.click('#saveFile');
    // 網站擋下載時會標紅：不等到逾時，馬上回報
    const stop = page.waitForFunction((v) => [...document.querySelectorAll(v + ' .msg.err')].some((m) => m.textContent) || document.querySelector(v + ' .bad'), '#a4View', { timeout: 60000 }).then(() => null, () => null);
    const d = await Promise.race([wait, stop]);
    if (!d) die('網站沒有出圖：' + notes.join('；') + '｜' + log.join('｜'));
    await d.saveAs(JOB.out);
    return { saved: JOB.out, siteName: d.suggestedFilename(), notes, auto, log };
  } finally { page.off('dialog', onDialog); }
}
