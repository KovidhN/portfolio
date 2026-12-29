const introEl = document.getElementById('intro');
const skipIntro = () => {
  if (!introEl) return;
  introEl.remove();
};
if (introEl && !document.documentElement.classList.contains('skip-intro')) {
  try {
    sessionStorage.setItem('kn-intro-seen', '1');
  } catch (e) {}
  introEl.onclick = skipIntro;
  const onIntroKey = (e) => {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
      if (document.getElementById('intro')) {
        skipIntro();
        document.removeEventListener('keydown', onIntroKey);
      }
    }
  };
  document.addEventListener('keydown', onIntroKey);
  setTimeout(() => {
    skipIntro();
    document.removeEventListener('keydown', onIntroKey);
  }, 2900);
} else if (introEl) {
  introEl.remove();
}

const io = new IntersectionObserver(
  (es) => es.forEach((e) => e.target.classList.toggle('on', e.isIntersecting)),
  { threshold: 0.08 }
);
document.querySelectorAll('section').forEach((s) => io.observe(s));

// Theme: colours blend continuously while you drag (avoiding mid-grey low-contrast zone)
const applyTheme = (val, persist) => {
  const v = Math.max(0, Math.min(100, Number(val) || 0));
  const root = document.documentElement;
  const dark = v > 50;
  // Blend smoothly within each polarity so body text stays >= 4.5:1 everywhere
  const bgd = dark ? 64 + ((v - 51) / 49) * 36 : (v / 50) * 38;
  root.style.setProperty('--d', v + '%');
  root.style.setProperty('--bgd', bgd.toFixed(1) + '%');
  root.style.setProperty('--topd', dark ? v + '%' : '0%');
  root.classList.toggle('d', dark);
  t.value = String(v);
  t.style.setProperty('--r', v * 3.6 + 'deg');
  if (persist) {
    try {
      localStorage.setItem('kn-theme', String(v));
    } catch (e) {}
  }
};
let initialTheme = 0;
try {
  const saved = localStorage.getItem('kn-theme');
  if (saved !== null) initialTheme = Number(saved);
} catch (e) {}
applyTheme(initialTheme, false);
t.oninput = () => applyTheme(t.value, true);

// Music: lazy-load only when played (play / pause only)
m.onclick = () => {
  if (!a.getAttribute('src') && a.dataset.src) {
    a.src = a.dataset.src;
    a.load();
  }
  if (a.paused) a.play().catch(() => {});
  else a.pause();
};
a.onplay = () => {
  m.textContent = '❚❚';
  m.setAttribute('aria-pressed', 'true');
  m.setAttribute('aria-label', 'Pause title track');
};
a.onpause = () => {
  m.textContent = '♪';
  m.setAttribute('aria-pressed', 'false');
  m.setAttribute('aria-label', 'Play title track');
};

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const safeUrl = (u = '') => {
  const s = String(u).trim();
  if (!s) return '';
  if (/^(https?:|data:|mailto:)/i.test(s)) return s;
  return encodeURI(s.replace(/^\/+/, ''))
    .replace(/'/g, '%27')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29');
};
const isPlaceholder = (s = '') => {
  const str = String(s).trim();
  return !str || (str.startsWith('[') && str.endsWith(']'));
};
const ban = (p, i) =>
  `<div class="ban tex ${i % 2 ? 'gold' : 'blue'}" aria-hidden="true">${
    p.banner ? `<img src="${esc(safeUrl(p.banner))}" alt="" loading="lazy" decoding="async">` : ''
  }</div>`;

let shots = [],
  shotTitle = '',
  at = 0,
  lastDialogFocus = null,
  lastLbFocus = null;

const show = (i) => {
  at = (i + shots.length) % shots.length;
  li.classList.remove('flip');
  void li.offsetWidth;
  li.classList.add('flip');
  li.src = safeUrl(shots[at]);
  li.alt = `${shotTitle} — photo ${at + 1} of ${shots.length}`;
};

function open_(p, i, isPost) {
  lastDialogFocus = document.activeElement;
  const photos = (p.photos || []).filter(Boolean).slice(0, 3);
  db.innerHTML =
    ban(p, i) +
    `<div class="txt"><h3>${esc(p.title)}</h3>${p.date ? `<small>${esc(p.date)}</small>` : ''}
    <p>${esc((p.text || '').split(/\s+/).slice(0, 100).join(' '))}</p>
    ${p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">View project</a>` : ''}
    ${
      isPost && photos.length
        ? `<div class="cards">${photos
            .map(
              (s, k) =>
                `<button type="button" aria-label="View photo ${k + 1} of ${photos.length}"><img src="${esc(safeUrl(s))}" alt="${esc(p.title)} — photo ${k + 1}" loading="lazy" decoding="async"></button>`
            )
            .join('')}</div>`
        : ''
    }</div>`;
  db.querySelectorAll('.cards button').forEach(
    (b, n) =>
      (b.onclick = () => {
        lastLbFocus = b;
        shots = photos;
        shotTitle = p.title || 'Blog post';
        lb.showModal();
        show(n);
      })
  );
  d.showModal();
  d.scrollTop = 0;
}

d.addEventListener('close', () => {
  if (lastDialogFocus && typeof lastDialogFocus.focus === 'function') {
    lastDialogFocus.focus();
  }
  lastDialogFocus = null;
});
lb.addEventListener('close', () => {
  if (lastLbFocus && typeof lastLbFocus.focus === 'function') {
    lastLbFocus.focus();
  }
  lastLbFocus = null;
});

function wireArrows(box) {
  const wrap = box && box.closest('.rail-wrap');
  if (!wrap) return;
  const prev = wrap.querySelector('.rail-btn.prev');
  const next = wrap.querySelector('.rail-btn.next');
  if (!prev || !next) return;
  const step = () => Math.max(260, Math.round(box.clientWidth * 0.75));
  const update = () => {
    const canScroll = box.scrollWidth > box.clientWidth + 4;
    prev.hidden = !canScroll;
    next.hidden = !canScroll;
    if (canScroll) {
      prev.disabled = box.scrollLeft <= 2;
      next.disabled = box.scrollLeft + box.clientWidth >= box.scrollWidth - 2;
    }
  };
  const scrollBehavior = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  prev.onclick = () => box.scrollBy({ left: -step(), behavior: scrollBehavior() });
  next.onclick = () => box.scrollBy({ left: step(), behavior: scrollBehavior() });
  box.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

function fill(list, box, isPost) {
  if (!box) return;
  const existing = box.querySelectorAll('article.card');
  if (existing.length) {
    existing.forEach((card) => {
      const idx = Number(card.dataset.idx);
      const item = list[idx];
      const btn = card.querySelector('.card-open');
      if (btn && item) btn.onclick = () => open_(item, idx, isPost);
    });
    wireArrows(box);
    return;
  }
  list.forEach((p, i) => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML =
      `<button class="card-open" type="button" aria-label="Open details for ${esc(p.title)}">${ban(p, i)}<h3>${esc(p.title)}</h3></button>` +
      (isPost && p.date ? `<time class="card-date" datetime="${esc(p.date)}">${esc(p.date)}</time>` : '') +
      (p.text ? `<p class="card-desc">${esc(String(p.text).trim().split(/\s+/).slice(0, 100).join(' '))}</p>` : '') +
      (p.link ? `<a class="card-link" href="${esc(p.link)}" target="_blank" rel="noopener">View project</a>` : '');
    card.querySelector('.card-open').onclick = () => open_(p, i, isPost);
    box.appendChild(card);
  });
  wireArrows(box);
}

async function load(url, box, isPost) {
  if (!box) return;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  let data = await res.json();
  if (isPost) data = data.filter((p) => p && !isPlaceholder(p.title) && !isPlaceholder(p.text));
  fill(data, box, isPost);
}

load('content/projects.json', document.getElementById('rail'), false);
load('content/posts.json', document.getElementById('blog'), true);

x.onclick = () => d.close();
lx.onclick = () => lb.close();
nx.onclick = li.onclick = () => show(at + 1);
lb.addEventListener('keydown', (e) => {
  if (!shots.length) return;
  if (e.key === 'ArrowRight') show(at + 1);
  if (e.key === 'ArrowLeft') show(at - 1);
});
for (const el of [d, lb]) el.addEventListener('click', (e) => e.target === el && el.close());
