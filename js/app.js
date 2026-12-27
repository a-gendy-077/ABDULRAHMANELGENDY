(() => {
  const $ = id => document.getElementById(id), root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const net = navigator.connection || {}, light = still || net.saveData || /(^|-)2g$/.test(net.effectiveType || '');

  // شاشة التحميل: دورة واحدة على الأقل حتى لا تومض
  const t0 = performance.now(), done = () => setTimeout(() => $('loader').classList.add('done'), Math.max(0, 900 - (performance.now() - t0)));
  document.readyState === 'complete' ? done() : addEventListener('load', done);
  setTimeout(done, 2600);

  // ظهور العناصر عند الوصول إليها
  const seen = new IntersectionObserver(es => {
    let i = 0;
    es.forEach(e => { if (e.isIntersecting) { e.target.style.transitionDelay = Math.min(i++, 4) * 70 + 'ms'; e.target.classList.add('in'); seen.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv').forEach(e => seen.observe(e));

  // الصورة الثابتة أولاً، والـ GIF يُحمّل عند ظهور الكارت فقط (٣ ملفات في المرة)
  const queue = [], gifs = light ? [] : [...document.querySelectorAll('img[data-gif]')]; let busy = 0, held = false;
  const isGif = im => im.src.endsWith('.gif');
  const want = im => { if (!im.wait && !isGif(im)) { im.wait = true; queue.push(im); } };
  const rest = im => { if (isGif(im)) im.src = im.dataset.still; };
  const pump = () => {
    while (!held && busy < 3 && queue.length) {
      const im = queue.shift(); im.wait = false;
      if (!im.near) continue;
      busy++;
      const pre = new Image(), end = ok => { busy--; if (ok && im.near && !held) im.src = pre.src; pump(); };
      pre.onload = () => end(true); pre.onerror = () => end(false); pre.src = im.dataset.gif;
    }
  };
  // أثناء فتح نافذة العرض تتوقف الـ GIFs التي خلفها، وتعود بعد الإغلاق
  const hold = on => { held = on; if (on) gifs.forEach(rest); else { gifs.forEach(im => im.near && want(im)); pump(); } };
  if (!light) {
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        const im = e.target; im.near = e.isIntersecting;
        if (im.near) want(im); else rest(im);
      });
      pump();
    }, { rootMargin: '160px 60px' });
    gifs.forEach(im => { im.dataset.still = im.getAttribute('src'); io.observe(im); });
  }

  // قائمة الموبايل
  const nav = $('nav'), burger = document.querySelector('.burger');
  const menu = open => { nav.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => e.target.closest('a') && menu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });

  // نافذة العرض
  const works = JSON.parse($('works').textContent), lb = $('lb'), img = $('lb-img'), bar = $('lb-bar');
  let list = works, at = 0, auto = false, timer = 0, token = 0, run = null, pushed = false;
  const small = () => innerWidth < 760;
  const src = w => `gif/${w.id}${small() ? '' : '-lg'}.gif`;

  const tick = w => {
    if (run) { run.cancel(); run = null; }
    clearTimeout(timer);
    if (!auto) return;
    const ms = Math.max(3500, w.n * 1000);
    run = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, fill: 'forwards' });
    timer = setTimeout(() => go(at + 1), ms);
  };
  const show = () => {
    const w = list[at], my = ++token;
    if (run) { run.cancel(); run = null; }
    clearTimeout(timer);
    $('lb-l').textContent = w.l; $('lb-t').textContent = w.t; $('lb-d').textContent = w.d; $('lb-s').textContent = w.s; $('lb-f').textContent = w.f;
    $('lb-c').textContent = `${at + 1} من ${list.length}`;
    const f = img.parentNode; f.style.setProperty('--ar', w.r); f.style.setProperty('--mw', (w.r > 1 ? 1080 : w.r > .7 ? 720 : 540) + 'px');
    img.alt = `لقطة متحركة من «${w.t}»`; img.src = `gif/${w.id}.jpg`;
    bar.classList.add('wait');
    const pre = new Image();
    pre.onload = () => {
      if (my !== token || !lb.open) return;
      img.src = pre.src; bar.classList.remove('wait'); tick(w);
      if (list.length > 1) new Image().src = src(list[(at + 1) % list.length]);
    };
    pre.onerror = () => { if (my === token) { bar.classList.remove('wait'); tick(w); } };
    pre.src = src(w);
    history.replaceState(null, '', '#v-' + w.id);
  };
  const go = i => { at = (i + list.length) % list.length; show(); };
  const setAuto = on => {
    auto = on; lb.classList.toggle('auto', on); $('lb-auto').setAttribute('aria-pressed', on);
    $('lb-auto').lastElementChild.textContent = on ? 'إيقاف مؤقت' : 'تشغيل متتابع';
  };
  // فتح النافذة يضيف خطوة في السجل، فزر الرجوع في الموبايل يغلقها بدل أن يخرج من الموقع
  const open = (l, i, on) => {
    list = l; at = i; setAuto(on); root.classList.add('lock');
    if (!lb.open) { hold(true); lb.showModal(); const h = '#v-' + l[i].id; if (location.hash !== h) { history.pushState(null, '', h); pushed = true; } }
    show();
  };
  const section = s => s === 'all' ? works : works.filter(w => w.sec === s);

  document.addEventListener('click', e => {
    const card = e.target.closest('.ep,.ls'), reel = e.target.closest('[data-reel]');
    if (card) { const id = card.querySelector('[data-open]').dataset.open, w = works.find(x => x.id === id), l = section(w.sec); open(l, l.indexOf(w), false); }
    else if (reel) open(section(reel.dataset.reel), 0, true);
  });
  $('lb-next').addEventListener('click', () => go(at + 1));
  $('lb-prev').addEventListener('click', () => go(at - 1));
  $('lb-auto').addEventListener('click', () => { setAuto(!auto); if (!bar.classList.contains('wait')) tick(list[at]); });
  $('lb-x').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-m') || e.target.classList.contains('lb-in')) lb.close(); });
  lb.addEventListener('close', () => {
    token++; clearTimeout(timer); if (run) { run.cancel(); run = null; }
    img.removeAttribute('src'); root.classList.remove('lock'); hold(false);
    if (pushed) { pushed = false; history.back(); }
    else if (location.hash.startsWith('#v-')) history.replaceState(null, '', location.pathname + location.search);
  });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(at + 1); else if (e.key === 'ArrowRight') go(at - 1); });
  let x0 = null;
  lb.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  lb.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 55) go(at + (dx > 0 ? 1 : -1)); x0 = null; });

  // رابط مباشر لعمل واحد: ‎#v-khabta
  const fromHash = () => {
    const m = location.hash.match(/^#v-([\w-]+)$/), w = m && works.find(x => x.id === m[1]);
    if (w) { const l = section(w.sec); open(l, l.indexOf(w), false); }
    return !!w;
  };
  addEventListener('popstate', () => { if (!fromHash() && lb.open) { pushed = false; lb.close(); } });
  fromHash();
})();
