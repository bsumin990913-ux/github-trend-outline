(() => {
  const slides = [...document.querySelectorAll('.slide')], $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const last = slides.length - 1, MOVE = 800;
  let at = -1, lock = 0, tidy = 0;

  // 숫자가 0에서 올라간다. "약 12만 3천", "26.1%", "157개" 세 가지 꼴만 다룬다.
  let runs = [];
  const stop = () => { runs.forEach(r => { cancelAnimationFrame(r.raf); r.el.textContent = r.text; }); runs = []; };
  const count = slide => slide.querySelectorAll('.st-frame b, .sf-num strong').forEach((el, i) => {
    const text = el.textContent, m = text.match(/^약 (?:(\d+)만)? ?(?:(\d+)천)?$/), n = text.match(/^([\d.]+)(\D*)$/);
    if (!m && !n) return;
    const end = m ? (+m[1] || 0) * 10 + (+m[2] || 0) : +n[1], digits = n ? (n[1].split('.')[1] || '').length : 0;
    const draw = v => {
      if (n) return v.toFixed(digits) + n[2];
      const k = Math.round(v), a = Math.floor(k / 10), b = k % 10;
      return '약 ' + ([a && a + '만', b && b + '천'].filter(Boolean).join(' ') || '0');
    };
    const run = { el, text }, t0 = performance.now() + 700 + i * 120;
    const step = now => {
      const t = Math.max(0, Math.min(1, (now - t0) / 1200));
      el.textContent = t === 1 ? text : draw(end * (1 - (1 - t) ** 4));
      if (t < 1) run.raf = requestAnimationFrame(step);
    };
    runs.push(run); el.textContent = draw(0); run.raf = requestAnimationFrame(step);
  });

  const go = i => {
    i = Math.max(0, Math.min(last, i));
    if (i === at) return;
    const s = slides[i];
    at = i; lock = performance.now() + MOVE;
    slides.forEach((x, k) => { x.classList.toggle('cur', k === i); x.classList.toggle('past', k < i); x.inert = k !== i; });
    s.scrollTop = 0;
    s.classList.remove('on'); void s.offsetWidth; s.classList.add('on');
    clearTimeout(tidy);
    tidy = setTimeout(() => slides.forEach(x => x !== s && x.classList.remove('on')), MOVE);
    stop(); if (!reduced.matches) count(s);
    $('no').textContent = s.dataset.no; $('prev').disabled = i === 0; $('next').disabled = i === last;
    $('note').textContent = s.dataset.note || '';
    document.querySelector('.bar').style.setProperty('--p', (i + 1) / slides.length);
    try { history.replaceState(null, '', '#' + s.id); } catch {}
  };

  // 창이 낮아 내용이 넘치는 장에서는 먼저 안쪽을 끝까지 내린 뒤 다음 장으로 간다. offset 값은 등장 효과의 영향을 받지 않는다.
  const room = dir => {
    const s = slides[at];
    if (dir < 0) return s.scrollTop > 2;
    const end = Math.max(...[...s.children].map(c => c.offsetTop + c.offsetHeight));
    return end - s.clientHeight - s.scrollTop > 4 && s.scrollHeight - s.clientHeight - s.scrollTop > 2;
  };

  // 휠 한 번에 한 장. 트랙패드가 손을 뗀 뒤 흘려보내는 신호로 여러 장이 넘어가지 않게 한다.
  let wheelAt = 0, sum = 0, used = false, prev = 0, inner = 0;
  $('stage').addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    const side = Math.abs(e.deltaX) > Math.abs(e.deltaY), d = (side ? e.deltaX : e.deltaY) * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1);
    if (!d) return;
    const now = performance.now(), size = Math.abs(d);
    if (now - wheelAt > 180) { sum = 0; used = false; }
    else if (used && now > lock && now > inner && (size > prev * 1.5 && size > 30 || size >= 100 && size === prev)) { sum = 0; used = false; }
    wheelAt = now; prev = size;
    if (now < lock) { e.preventDefault(); used = true; return; }
    if (!side && room(Math.sign(d))) { used = true; inner = now + 300; return; }
    e.preventDefault();
    if (used) return;
    sum += d;
    if (Math.abs(sum) >= 30) { used = true; go(at + Math.sign(sum)); }
  }, { passive: false });

  // 손가락은 좌우로 밀거나, 장의 끝에서 위아래로 밀면 넘어간다. 마우스는 좌우로 끈다.
  let from = null;
  $('stage').addEventListener('touchstart', e => { const t = e.touches[0]; from = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, up: !room(-1), down: !room(1) } : null; }, { passive: true });
  $('stage').addEventListener('touchend', e => {
    if (!from) return;
    const t = e.changedTouches[0], x = from.x - t.clientX, y = from.y - t.clientY, f = from; from = null;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.3) go(at + Math.sign(x));
    else if (Math.abs(y) > 60 && Math.abs(y) > Math.abs(x) * 1.3 && (y > 0 ? f.down : f.up)) go(at + Math.sign(y));
  });
  let grab = null;
  $('stage').addEventListener('pointerdown', e => { grab = e.pointerType === 'mouse' && e.button === 0 ? e.clientX : null; });
  addEventListener('pointerup', e => {
    if (grab === null) return;
    const x = grab - e.clientX; grab = null;
    if (Math.abs(x) > 80 && !String(getSelection())) go(at + Math.sign(x));
  });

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
    if (move) {
      e.preventDefault();
      if (!/Left|Right/.test(e.key) && room(move)) slides[at].scrollBy({ top: move * slides[at].clientHeight * .8, behavior: reduced.matches ? 'auto' : 'smooth' });
      else go(at + move);
    }
    else if (e.key === 'Home') { e.preventDefault(); go(0); }
    else if (e.key === 'End') { e.preventDefault(); go(last); }
    else if (e.key.toLowerCase() === 'f') full();
    else if (e.key.toLowerCase() === 'n') talk();
  });
  const byHash = () => slides.findIndex(s => '#' + s.id === location.hash);
  addEventListener('hashchange', () => { const i = byHash(); if (i >= 0) go(i); });
  go(Math.max(0, byHash()));

  // 캐릭터의 눈이 마우스 쪽을 본다.
  if (matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) {
    let raf = 0;
    addEventListener('pointermove', e => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        for (const b of slides[at].querySelectorAll('.bot')) {
          const r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 160);
          b.style.setProperty('--ex', (x / d * 6 * k).toFixed(1) + 'px'); b.style.setProperty('--ey', (y / d * 5 * k).toFixed(1) + 'px');
        }
      });
    }, { passive: true });
  }
})();
