/* Search, filters, and automatic updates from OpenAlex.
   Entries live in publications.html. When the page opens it asks OpenAlex for works
   linked to the ORCID below, refreshes citation counts, and adds new works. */
{
  const ORCID = '0000-0001-9172-2866';
  // Add a DOI here to keep an unwanted or duplicate record off the page.
  const HIDE = ['10.5281/zenodo.24931170', '10.21203/rs.3.rs-654453/v1', '10.2139/ssrn.3422457'];
  const NEW_FROM = 2026; // only works from this year on are added automatically

  const list = document.querySelector('.pub-list');
  const buttons = [...document.querySelectorAll('[data-show]')];
  const search = document.getElementById('pub-search'), count = document.getElementById('pub-count');
  let type = 'all';
  const show = () => {
    const q = search.value.trim().toLowerCase(), items = [...list.children]; let n = 0;
    for (const li of items) {
      const ok = (type === 'all' || li.dataset.type === type) && li.textContent.toLowerCase().includes(q);
      li.hidden = !ok; if (ok) n++;
    }
    for (const b of buttons) b.setAttribute('aria-pressed', b.dataset.show === type);
    count.textContent = n ? `Showing ${n} of ${items.length}` : 'Nothing matches. Try another word, or choose All.';
  };
  buttons.forEach(b => b.addEventListener('click', () => { type = b.dataset.show; show(); }));
  search.addEventListener('input', () => { if (search.value && type !== 'all') type = 'all'; show(); });
  document.querySelector('.pub-tools').hidden = false;
  show();

  const plain = s => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const el = (tag, text, cls) => { const x = document.createElement(tag); if (text) x.textContent = text; if (cls) x.className = cls; return x; };
  const cited = (box, n) => {
    if (!n) return;
    let more = box.querySelector('.more'); if (!more) box.append(more = el('p', '', 'more'));
    let c = more.querySelector('.cites'); if (!c) more.prepend(c = el('span', '', 'cites'));
    c.textContent = n + (n === 1 ? ' citation' : ' citations');
  };
  const kind = t => ({ article: 'journal', review: 'journal', dissertation: 'thesis', dataset: 'thesis' })[t] || (/conference/.test(t) ? 'talk' : 'other');
  const update = works => {
    const byDoi = new Map(), titles = new Set();
    for (const li of list.children) { if (li.dataset.doi) byDoi.set(li.dataset.doi, li); titles.add(plain(li.querySelector('h3').textContent)); }
    for (const w of works) {
      const doi = (w.doi || '').replace('https://doi.org/', '').toLowerCase(), known = byDoi.get(doi);
      if (doi && known) { cited(known.querySelector('div'), w.cited_by_count); continue; }
      if (!doi || HIDE.includes(doi) || !(w.publication_year >= NEW_FROM) || !w.title || titles.has(plain(w.title))) continue;
      const li = el('li'), box = el('div'), h = el('h3'), a = el('a', w.title);
      li.dataset.type = kind(w.type); li.dataset.doi = doi; a.href = 'https://doi.org/' + doi; h.append(a);
      box.append(h, el('p', (w.authorships || []).map(x => x.author.display_name).join(', ')));
      const venue = w.primary_location?.source?.display_name; if (venue) box.append(el('p', venue));
      cited(box, w.cited_by_count);
      li.append(el('span', String(w.publication_year), 'year'), box);
      list.prepend(li); titles.add(plain(w.title)); byDoi.set(doi, li);
    }
    document.getElementById('sync-note').textContent = 'Updated automatically.';
    show();
  };
  (async () => {
    try {
      const url = `https://api.openalex.org/works?filter=author.orcid:${ORCID}&per-page=100&select=title,publication_year,type,doi,cited_by_count,primary_location,authorships`;
      const r = await fetch(url); if (!r.ok) return;
      update((await r.json()).results || []);
    } catch { /* offline or blocked: the saved list stays as it is */ }
  })();
}
