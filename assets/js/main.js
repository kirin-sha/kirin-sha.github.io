// キリン舎HP：data/ のJSONを読んで、投稿の形で並べる
{
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => (/^https:\/\//.test(u || '') ? u : '');
  const host = (u) => { try { return new URL(u).hostname; } catch { return ''; } };
  const jpDate = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? `${Number(m[2])}月${Number(m[3])}日` : ''; };
  const getJSON = (path) => fetch(path, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

  // 画像は週1回の読み込みで取ったURLを使い、元のサイトから直接表示する。読めないときは画像を外して文字だけにする
  const thumb = (img) => (safeUrl(img) ? `<img class="thumb" src="${esc(img)}" alt="" loading="lazy" decoding="async">` : '');
  const linkcard = (title, url, img) => (safeUrl(url)
    ? `<a class="linkcard${safeUrl(img) ? ' has-thumb' : ''}" href="${esc(url)}">${thumb(img)}<span class="lc-text">${esc(title)}<small>${esc(host(url))}</small></span></a>`
    : `<div class="linkcard">${esc(title)}</div>`);

  const post = ({ kind, label, date, text, image, imageAlt, title, url, links, pinned, thumbImg }) => `
    <article class="post" data-k="${kind}">
      <img class="av" src="assets/img/logo.svg" alt="">
      <div class="pbody">
        ${pinned ? '<span class="pin">固定</span>' : ''}
        <div class="pmeta"><b>キリン舎</b> · ${esc(label)}${date ? ` · ${esc(jpDate(date))}` : ''}</div>
        ${text ? `<p>${esc(text)}</p>` : ''}
        ${image ? `<img class="shot" src="${esc(image)}" alt="${esc(imageAlt)}" loading="lazy">` : ''}
        ${links ? links.map((l) => linkcard(l.title, l.url)).join('') : linkcard(title, url, thumbImg)}
      </div>
    </article>`;

  Promise.all([getJSON('data/works.json'), getJSON('data/feeds.json')]).then(([works, feeds]) => {
    const posts = [];
    // キーボード：works.json の keyboards（公開済みのものだけ）。feature に書いたキーボードは写真つきで先頭に固定する
    const keyboards = works?.keyboards || [];
    const f = works?.feature;
    const kbPost = (k, pinned) => post({
      kind: 'kb', label: 'キーボード', pinned,
      text: pinned ? f.desc : `${k.name}の紹介ページ、ビルドガイド、設計データです。`,
      image: pinned ? f.image : '', imageAlt: `${k.name}の写真`,
      links: (k.links || []).map((l) => ({ title: `${k.name} ${l.title}`, url: l.url })),
    });
    const featured = keyboards.find((k) => f && k.name === f.keyboard);
    if (featured) posts.push(kbPost(featured, true));

    // フィードごとの種類（タブの data-f）、表示名、投稿の本文
    // noteは週報の精選版、Shuhoは週報の英語版なので、週報のタブにまとめる。どのサイトかは表示名で分かる
    const sources = [
      ['weekly', 'wk', '週報', '週報を更新しました。'],
      ['blog', 'blog', 'ブログ', 'ブログを更新しました。'],
      ['note', 'wk', 'note', 'noteを更新しました。'],
      ['shuho', 'wk', 'Shuho', 'Shuho（英語版）を更新しました。'],
    ];
    const dated = sources
      .flatMap(([key, kind, label, text]) => (feeds?.[key] || []).slice(0, 5).map((it) => ({ kind, label, text, title: it.title, url: it.url, date: it.date, thumbImg: it.image })))
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    dated.forEach((it) => posts.push(post(it)));

    keyboards.filter((k) => k !== featured).forEach((k) => posts.push(kbPost(k, false)));

    const feed = document.getElementById('feed');
    feed.innerHTML = posts.join('') || '<p class="empty">投稿を読み込めませんでした。</p>';
    feed.querySelectorAll('img.thumb').forEach((img) => img.addEventListener('error', () => {
      img.closest('.linkcard')?.classList.remove('has-thumb');
      img.remove();
    }));
    // BOOTH：Xのメディア欄のように、商品画像を3列のタイルで並べる（BOOTHのタブを押したときだけ表示）
    const booth = (feeds?.booth || []).filter((it) => safeUrl(it.url));
    document.getElementById('shop-grid').innerHTML = booth.map((it) => `
      <a class="tile" href="${esc(it.url)}" title="${esc(it.title)}">${safeUrl(it.image)
        ? `<img src="${esc(it.image)}" alt="${esc(it.title)}" loading="lazy" decoding="async">`
        : `<span>${esc(it.title)}</span>`}</a>`).join('')
      // HPに出すのは新しい12件だけなので、最後にBOOTHのショップの商品一覧へのリンクを置く
      + (booth.length ? '<a class="tile-more" href="https://kirinsha.booth.pm/items">ほかの商品もBOOTHで見る →</a>' : '');
    document.querySelectorAll('#shop-grid img').forEach((img) => img.addEventListener('error', () => {
      const span = document.createElement('span');
      span.textContent = img.alt;
      img.replaceWith(span);
    }));
    if (booth.length) document.querySelector('.tabs [data-f="shop"]').hidden = false;

    // 投稿があるフィードのタブだけを表示する
    sources.forEach(([key, kind]) => {
      const tab = document.querySelector(`.tabs [data-f="${kind}"]`);
      if (tab && feeds?.[key]?.length) tab.hidden = false;
    });

    // 右欄のキーボード：名前の下に、紹介ページ・ビルドガイド・設計データを並べる
    if (safeUrl(works?.repo?.url)) document.getElementById('repo-link').href = works.repo.url;
    const sublink = (l) => (safeUrl(l.url) ? `<a href="${esc(l.url)}">${esc(l.title)}</a>` : esc(l.title));
    document.getElementById('works-list').innerHTML = keyboards.map((k) => {
      const first = (k.links || []).find((l) => safeUrl(l.url));
      const name = first ? `<a class="name" href="${esc(first.url)}">${esc(k.name)}</a>` : `<span class="name">${esc(k.name)}</span>`;
      return `<li>${name}<span class="sub">${(k.links || []).map(sublink).join(' · ')}</span></li>`;
    }).join('') || '<li class="empty">準備中です</li>';

    const latest = feeds?.weekly?.[0];
    const no = /第(\d+)回/.exec(latest?.title || '')?.[1];
    const count = keyboards.length;
    document.getElementById('stats').innerHTML =
      (no ? `<span>週報 <b>第${esc(no)}回</b>まで</span>` : '') + `<span>公開キーボード <b>${esc(count)}</b>台</span>`;
    if (feeds?.updated) document.getElementById('updated').textContent = `ブログの新着: ${feeds.updated} 時点`;
  });

  // タブ：押した種類の投稿だけを表示する
  const tabs = document.querySelectorAll('.tabs button');
  tabs.forEach((b) => b.addEventListener('click', () => {
    tabs.forEach((x) => x.setAttribute('aria-selected', x === b ? 'true' : 'false'));
    const shop = b.dataset.f === 'shop';
    document.getElementById('feed').hidden = shop;
    document.getElementById('shop-grid').hidden = !shop;
    document.querySelectorAll('.post').forEach((p) => { p.hidden = !(b.dataset.f === 'all' || p.dataset.k === b.dataset.f); });
  }));
}
