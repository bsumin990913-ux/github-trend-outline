(() => {
  const slides = [...document.querySelectorAll('.slide')], $ = id => document.getElementById(id);
  let at = 0, lock = 0;
  const show = i => { at = i; $('no').textContent = slides[i].dataset.no; $('prev').disabled = i === 0; $('next').disabled = i === slides.length - 1; $('note').textContent = slides[i].dataset.note || ''; };
  const go = i => {
    i = Math.max(0, Math.min(slides.length - 1, i));
    lock = performance.now() + 700; show(i);
    slides[i].scrollIntoView({ block: 'start' });
  };
  addEventListener('scroll', () => {
    if (performance.now() < lock) return;
    const i = slides.findIndex(s => s.getBoundingClientRect().bottom > innerHeight / 2);
    if (i >= 0 && i !== at) show(i);
  }, { passive: true });
  $('prev').onclick = () => go(at - 1);
  $('next').onclick = () => go(at + 1);
  const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
  $('full').onclick = full;
  document.addEventListener('fullscreenchange', () => { $('full').textContent = document.fullscreenElement ? '전체 화면 끝내기' : '전체 화면'; });
  const talk = () => { const n = $('note'); n.hidden = !n.hidden; $('talk').setAttribute('aria-expanded', String(!n.hidden)); };
  $('talk').onclick = talk;
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ' && e.target.closest?.('button')) return;
    const move = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (move) { e.preventDefault(); go(at + move); }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
    else if (e.key.toLowerCase() === 'f') full();
    else if (e.key.toLowerCase() === 'n') talk();
  });
  show(0);

  // 화면에 들어온 슬라이드에만 등장 움직임을 준다.
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); seen.unobserve(e.target); } }), { threshold: .12 });
  slides.forEach(s => seen.observe(s));

  // 캐릭터의 눈이 마우스 쪽을 본다.
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    const bots = [...document.querySelectorAll('.bot')];
    let raf = 0;
    addEventListener('pointermove', e => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        for (const b of bots) {
          const r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 160);
          b.style.setProperty('--ex', (x / d * 6 * k).toFixed(1) + 'px'); b.style.setProperty('--ey', (y / d * 5 * k).toFixed(1) + 'px');
        }
      });
    }, { passive: true });
  }
})();
