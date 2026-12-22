// キリン舎HP：data/ のJSONを読んでカードを表示する
{
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => (/^https:\/\//.test(u || '') ? u : '');
  const link = (title, url) => (safeUrl(url) ? `<a href="${esc(url)}">${esc(title)}</a>` : esc(title));

  const getJSON = (path) => fetch(path, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

  const renderFeature = (f) => {
    const el = document.getElementById('feature');
    if (!f) return;
    const img = f.image
      ? `<img class="photo" src="${esc(f.image)}" alt="${esc(f.title)}の写真">`
      : `<div class="photo">写真は assets/img/ に置いて works.json の image に書きます</div>`;
    const body = `${img}<span class="feature-title">${esc(f.title)}</span><p class="note">${esc(f.desc)}</p>`;
    el.innerHTML = safeUrl(f.url) ? `<a href="${esc(f.url)}" style="display:flex;flex-direction:column;gap:8px;text-decoration:none">${body}</a>` : body;
  };

  const renderList = (id, items, empty) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!items || !items.length) {
      el.innerHTML = `<li class="note">${esc(empty)}</li>`;
      return;
    }
    el.innerHTML = items
      .map((it) => `<li>${link(it.title, it.url)}${it.date ? `<span class="date">${esc(it.date)}</span>` : ''}${it.desc ? `<div class="note">${esc(it.desc)}</div>` : ''}</li>`)
      .join('');
  };

  Promise.all([getJSON('data/works.json'), getJSON('data/feeds.json')]).then(([works, feeds]) => {
    renderFeature(works?.feature);
    renderList('works-list', works?.works, '準備中です');
    renderList('weekly-list', feeds?.weekly?.slice(0, 3), '新着を読み込めませんでした');
    renderList('shuho-list', feeds?.shuho?.slice(0, 2), '新着は Substack で見られます');
    if (feeds?.updated) document.getElementById('updated').textContent = `ブログの新着: ${feeds.updated} 時点`;
  });

  // Xの投稿：data/x_posts.json に書いたURLの投稿を、1件ずつ埋め込む
  // （Xのタイムライン埋め込みは、Xにログインしていない人には表示されないため使わない）
  const showXFallback = (msg) => {
    const fb = document.getElementById('x-fallback');
    fb.textContent = msg;
    fb.hidden = false;
  };
  getJSON('data/x_posts.json').then((data) => {
    const urls = (data?.posts || []).filter((u) => /^https:\/\/(x|twitter)\.com\/kirinsha_keycap\/status\/\d+/.test(u)).slice(0, 5);
    const box = document.getElementById('x-posts');
    if (!urls.length) {
      showXFallback('Xでの近況は、下のリンクから見られます。');
      return;
    }
    box.innerHTML = urls
      .map((u) => `<blockquote class="twitter-tweet" data-lang="ja" data-dnt="true" data-conversation="none"><a href="${esc(u)}">Xの投稿を見る</a></blockquote>`)
      .join('');
    const s = document.createElement('script');
    s.src = 'https://platform.x.com/widgets.js';
    s.async = true;
    s.onerror = () => showXFallback('Xの投稿を読み込めませんでした。広告ブロッカーなどで止められている場合があります。');
    document.body.appendChild(s);
  });
}
