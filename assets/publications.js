/* Filters and search for the publication list. Entries live in index.html. */
{
  const items = [...document.querySelectorAll('.pub-list li')];
  const buttons = [...document.querySelectorAll('[data-show]')];
  const search = document.getElementById('pub-search'), count = document.getElementById('pub-count');
  let type = 'journal';
  const show = () => {
    const q = search.value.trim().toLowerCase(); let n = 0;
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
}
