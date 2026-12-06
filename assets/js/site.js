// Comportament comun: header, meniu mobil, animații, video YouTube la cerere, lightbox
(() => {
  const header = document.querySelector('.site-header');
  const onScroll = () => header && header.classList.toggle('solid', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const btn = document.querySelector('.menu-btn'), nav = document.querySelector('.nav');
  if (btn) btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });

  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // YouTube: se încarcă doar la click (mai rapid, fără cookie-uri până atunci)
  document.querySelectorAll('.yt').forEach(box => box.addEventListener('click', () => {
    if (box.querySelector('iframe')) return;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${box.dataset.id}?autoplay=1&rel=0&modestbranding=1`;
    f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    f.allowFullscreen = true; f.title = box.dataset.title || 'Video';
    box.append(f);
  }));

  // Galerii: „Arată toate”
  document.querySelectorAll('[data-more]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll(`#${b.dataset.more} [hidden]`).forEach(a => { a.hidden = false; });
    b.parentElement.remove();
  }));

  // Lightbox (folosit și de turul 360 prin window.Lightbox)
  const ICON = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    l: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 5l-7 7 7 7"/></svg>',
    r: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5l7 7-7 7"/></svg>',
  };
  const lb = document.createElement('div');
  lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
  lb.innerHTML = `<div class="lb-top"><span class="lb-count"></span><span class="sp"></span><button class="icon-btn lb-close" aria-label="Închide">${ICON.x}</button></div>
    <div class="lb-stage"><img alt=""><button class="icon-btn lb-prev" aria-label="Imaginea anterioară">${ICON.l}</button><button class="icon-btn lb-next" aria-label="Imaginea următoare">${ICON.r}</button></div>
    <div class="lb-cap"><h3></h3><div></div></div>`;
  document.body.append(lb);
  const img = lb.querySelector('img'), count = lb.querySelector('.lb-count');
  let items = [], i = 0, lastFocus;
  function show() {
    const it = items[i];
    img.hidden = !it.src; if (it.src) img.src = it.src; img.alt = it.title || '';
    count.textContent = items.length > 1 ? `${i + 1} / ${items.length}` : '';
    lb.querySelector('.lb-cap h3').textContent = it.title || '';
    lb.querySelector('.lb-cap div').innerHTML = it.html || '';
    lb.querySelector('.lb-cap').hidden = !it.title && !it.html;
    lb.querySelector('.lb-prev').hidden = lb.querySelector('.lb-next').hidden = items.length < 2;
    if (items[i + 1]?.src) new Image().src = items[i + 1].src;
  }
  function open(list, start = 0) { items = list; i = start; lastFocus = document.activeElement; show(); lb.classList.add('open'); lb.querySelector('.lb-close').focus(); }
  function close() { lb.classList.remove('open'); img.removeAttribute('src'); lastFocus?.focus?.(); }
  const step = d => { i = (i + d + items.length) % items.length; show(); };
  lb.querySelector('.lb-close').onclick = close;
  lb.querySelector('.lb-prev').onclick = () => step(-1);
  lb.querySelector('.lb-next').onclick = () => step(1);
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-stage')) close(); });
  addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1);
  });
  let tx = 0;
  lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50 && items.length > 1) step(d < 0 ? 1 : -1); });
  window.Lightbox = { open };

  document.querySelectorAll('.gallery').forEach(g => {
    const links = [...g.querySelectorAll('a')];
    links.forEach((a, k) => a.addEventListener('click', e => {
      e.preventDefault();
      open(links.map(l => ({ src: l.href, title: l.dataset.title })), k);
    }));
  });
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
