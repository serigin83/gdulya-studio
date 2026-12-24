(() => {
  'use strict';
  const maxButton = document.querySelector('.max-contact');
  const maxDetails = document.querySelector('#max-details');
  maxButton?.addEventListener('click', () => {
    maxDetails.hidden = !maxDetails.hidden;
    maxButton.setAttribute('aria-expanded', String(!maxDetails.hidden));
  });
  document.querySelector('#copy-max')?.addEventListener('click', async () => {
    const status = document.querySelector('#max-status');
    try {
      await navigator.clipboard.writeText('+79119490847');
      status.textContent = 'Номер скопирован. Вставьте его в поиск контактов MAX.';
    } catch {
      status.textContent = 'Скопируйте номер вручную: +7 911 949-08-47.';
    }
  });
  const buttons = [...document.querySelectorAll('[data-category]')];
  const rows = [...document.querySelectorAll('.price-row')];
  const search = document.querySelector('#service-search');
  const more = document.querySelector('#show-more');
  const empty = document.querySelector('#empty-results');
  const status = document.querySelector('#result-status');
  let active = 'nails';
  let expanded = false;
  const normalize = s => s.toLocaleLowerCase('ru').replace(/ё/g, 'е').trim();
  function filter() {
    const query = normalize(search.value);
    document.querySelector('#price-heading').textContent = query ? 'Результаты поиска' : buttons.find(b => b.dataset.category === active).textContent.trim() + ' — услуги и цены';
    const matches = rows.filter(row => query ? normalize(row.dataset.search).includes(query) : row.dataset.group === active);
    rows.forEach(row => row.hidden = true);
    matches.slice(0, expanded || query ? matches.length : 6).forEach(row => row.hidden = false);
    buttons.forEach(button => button.setAttribute('aria-pressed', String(!query && button.dataset.category === active)));
    more.hidden = !!query || matches.length <= 6;
    more.textContent = expanded ? 'Свернуть список' : `Все услуги направления (${matches.length})`;
    more.setAttribute('aria-expanded', String(expanded));
    empty.hidden = matches.length > 0;
    status.textContent = query ? `Найдено услуг: ${matches.length}` : `В направлении услуг: ${matches.length}`;
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    active = button.dataset.category; expanded = true; search.value = ''; filter();
    const heading = document.querySelector('#price-heading');
    heading.textContent = button.textContent.trim() + ' — услуги и цены';
    heading.focus({preventScroll: true});
    heading.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start'});
  }));
  search.addEventListener('input', () => { expanded = false; filter(); });
  more.addEventListener('click', () => {
    expanded = !expanded; filter();
    if (!expanded) document.querySelector('#services').scrollIntoView();
  });
  filter();
  const menu = document.querySelector('.nav');
  const menuToggle = document.querySelector('.menu-toggle');
  function closeMenu() { menu.classList.remove('is-open'); menuToggle.setAttribute('aria-expanded', 'false'); menuToggle.setAttribute('aria-label', 'Открыть меню'); menuToggle.textContent = '☰'; }
  menuToggle.addEventListener('click', () => {
    const open = menu.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menuToggle.textContent = open ? '×' : '☰';
  });
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { closeMenu(); menuToggle.focus(); } });
  document.addEventListener('click', e => { if (!e.target.closest('.header')) closeMenu(); });
  const gallery = document.querySelector('#photo-dialog');
  document.querySelectorAll('.work').forEach(button => button.addEventListener('click', () => {
    const img = button.querySelector('img');
    const modalImage = gallery.querySelector('img');
    modalImage.src = img.src; modalImage.alt = img.alt;
    gallery.querySelector('#photo-title').textContent = img.alt;
    gallery.showModal();
  }));
  gallery.querySelector('button').addEventListener('click', () => gallery.close());
  gallery.addEventListener('click', e => { if (e.target === gallery) { const r = gallery.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) gallery.close(); } });
})();
