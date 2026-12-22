// キリン舎HP：data/ のJSONを読んで、投稿の形で並べる
{
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => (/^https:\/\//.test(u || '') ? u : '');
  const host = (u) => { try { return new URL(u).hostname; } catch { return ''; } };
  const jpDate = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? `${Number(m[2])}月${Number(m[3])}日` : ''; };
  const getJSON = (path) => fetch(path, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

  const linkcard = (title, url) => (safeUrl(url)
    ? `<a class="linkcard" href="${esc(url)}">${esc(title)}<small>${esc(host(url))}</small></a>`
    : `<div class="linkcard">${esc(title)}</div>`);

  const post = ({ kind, label, date, text, image, imageAlt, title, url, pinned }) => `
    <article class="post" data-k="${kind}">
      <img class="av" src="assets/img/logo.svg" alt="">
      <div class="pbody">
        ${pinned ? '<span class="pin">固定</span>' : ''}
        <div class="pmeta"><b>キリン舎</b> · ${esc(label)}${date ? ` · ${esc(jpDate(date))}` : ''}</div>
        ${text ? `<p>${esc(text)}</p>` : ''}
        ${image ? `<img class="shot" src="${esc(image)}" alt="${esc(imageAlt)}" loading="lazy">` : ''}
        ${linkcard(title, url)}
      </div>
    </article>`;

  Promise.all([getJSON('data/works.json'), getJSON('data/feeds.json')]).then(([works, feeds]) => {
    const posts = [];
    const f = works?.feature;
    if (f) posts.push(post({ kind: 'kb', label: 'キーボード', text: f.desc, image: f.image, imageAlt: `${f.title}の写真`, title: `${f.title} 紹介ページ`, url: f.url, pinned: true }));

    // フィードごとの種類（タブの data-f）、表示名、投稿の本文
    const sources = [
      ['weekly', 'wk', '週報', '週報を更新しました。'],
      ['blog', 'blog', 'ブログ', 'ブログを更新しました。'],
      ['note', 'note', 'note', 'noteを更新しました。'],
      ['shuho', 'en', 'Shuho', 'Shuho（英語版）を更新しました。'],
    ];
    const dated = sources
      .flatMap(([key, kind, label, text]) => (feeds?.[key] || []).slice(0, 5).map((it) => ({ kind, label, text, ...it })))
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    dated.forEach((it) => posts.push(post(it)));

    (works?.works || []).forEach((w) => {
      if (f && w.url === f.url) return; // 固定の投稿と同じページは並べない
      posts.push(post({ kind: 'kb', label: 'キーボード', text: w.desc, title: w.title, url: w.url }));
    });

    const feed = document.getElementById('feed');
    feed.innerHTML = posts.join('') || '<p class="empty">投稿を読み込めませんでした。</p>';
    // 投稿があるフィードのタブだけを表示する
    sources.forEach(([key, kind]) => {
      const tab = document.querySelector(`.tabs [data-f="${kind}"]`);
      if (tab && feeds?.[key]?.length) tab.hidden = false;
    });

    const list = document.getElementById('works-list');
    list.innerHTML = (works?.works || []).map((w) => `<li>${safeUrl(w.url) ? `<a href="${esc(w.url)}">${esc(w.title)}</a>` : esc(w.title)}</li>`).join('') || '<li>準備中です</li>';

    const latest = feeds?.weekly?.[0];
    const no = /第(\d+)回/.exec(latest?.title || '')?.[1];
    const count = Number(works?.keyboards) || 1; // 公開キーボードの台数は works.json の keyboards に書く
    document.getElementById('stats').innerHTML =
      (no ? `<span>週報 <b>第${esc(no)}回</b>まで</span>` : '') + `<span>公開キーボード <b>${esc(count)}</b>台</span>`;
    if (feeds?.updated) document.getElementById('updated').textContent = `ブログの新着: ${feeds.updated} 時点`;
  });

  // タブ：押した種類の投稿だけを表示する
  const tabs = document.querySelectorAll('.tabs button');
  tabs.forEach((b) => b.addEventListener('click', () => {
    tabs.forEach((x) => x.setAttribute('aria-selected', x === b ? 'true' : 'false'));
    document.querySelectorAll('.post').forEach((p) => { p.hidden = !(b.dataset.f === 'all' || p.dataset.k === b.dataset.f); });
  }));
}
