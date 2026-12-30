{
  const $ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');

  // language: what the visitor chose before, otherwise the browser's
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  const speak = l => { root.dataset.lang = root.lang = l; for (const b of $('.lang button')) b.setAttribute('aria-pressed', String(b.dataset.set === l)); };
  speak(keep('homework-world-lang') || ((navigator.language || 'en').startsWith('th') ? 'th' : 'en'));
  for (const b of $('.lang button')) b.addEventListener('click', () => { speak(b.dataset.set); keep('homework-world-lang', b.dataset.set); });

  // clips play only while they can be seen, and all of them can be stopped
  const vids = $('.move video'), seen = new Set(), btn = document.getElementById('clips'); let off = calm.matches;
  const run = v => { if (!off && seen.has(v)) v.play().catch(() => {}); else v.pause(); };
  const paint = () => { btn.setAttribute('aria-pressed', String(off)); vids.forEach(run); };
  const watch = new IntersectionObserver(L => { for (const e of L) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); run(e.target); } }, { threshold: .35 });
  vids.forEach(v => watch.observe(v)); btn.addEventListener('click', () => { off = !off; paint(); }); paint();

  // the sideways rows: buttons and arrow keys
  for (const row of $('.moves, .places')) {
    const step = d => { const items = [...row.children], gap = items[1].offsetLeft - items[0].offsetLeft; row.scrollBy({ left: d * gap, behavior: calm.matches ? 'auto' : 'smooth' }); };
    const box = row.previousElementSibling; if (box?.classList.contains('turn')) for (const b of $('button', box)) b.addEventListener('click', () => step(+b.dataset.go));
    row.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); } });
  }

  // the limited banners count down to their last minute
  for (const left of $('.num[data-end]')) {
    const say = (en, th) => { $('[lang=en]', left)[0].textContent = en; $('[lang=th]', left)[0].textContent = th; };
    const count = () => { const m = Math.ceil((Date.parse(left.dataset.end) - Date.now()) / 6e4), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24, n = m % 60; if (m <= 0) { say('It is over', 'หมดเขตแล้ว'); clearInterval(tick); } else if (d) say(`${d} d ${h} h left`, `เหลือ ${d} วัน ${h} ชม.`); else say(`${h} h ${n} min left`, `เหลือ ${h} ชม. ${n} นาที`); };
    const tick = setInterval(count, 2e4); count();
  }

  // a place on the map brings its card into view
  for (const p of $('.pin')) p.addEventListener('click', e => { e.preventDefault(); const li = document.getElementById(p.hash.slice(1)), row = li.parentElement; for (const q of $('.pin')) q.classList.toggle('now', q === p); row.scrollTo({ left: li.offsetLeft - row.offsetLeft - 4, behavior: calm.matches ? 'auto' : 'smooth' }); const r = row.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 70) row.scrollIntoView({ block: 'end', behavior: calm.matches ? 'auto' : 'smooth' }); });
}
