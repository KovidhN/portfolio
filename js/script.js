intro.onclick = () => intro.remove();
const io = new IntersectionObserver(
  (es) => es.forEach((e) => e.target.classList.toggle('on', e.isIntersecting)),
  { threshold: 0.08 }
);
document.querySelectorAll('section').forEach((s) => io.observe(s));

// Theme: colours blend continuously while you drag (avoiding mid-grey low-contrast zone)
const setTheme = () => {
  const v = Number(t.value);
  const root = document.documentElement;
  const dark = v > 50;
  // Blend smoothly within each polarity so body text stays >= 4.5:1 everywhere
  const bgd = dark ? 64 + ((v - 51) / 49) * 36 : (v / 50) * 38;
  root.style.setProperty('--d', v + '%');
  root.style.setProperty('--bgd', bgd.toFixed(1) + '%');
  root.style.setProperty('--topd', dark ? v + '%' : '0%');
  root.classList.toggle('d', dark);
  t.style.setProperty('--r', v * 3.6 + 'deg');
};
t.oninput = setTheme;
setTheme();

// Music: play / pause only
m.onclick = () => (a.paused ? a.play() : a.pause());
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
  return encodeURI(s.replace(/^\/+/, '')).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29');
};
const ban = (p, i) =>
  `<div class="ban tex ${i % 2 ? 'gold' : 'blue'}" aria-hidden="true" ${
    p.banner ? `style="background:url('${esc(safeUrl(p.banner))}') center/cover"` : ''
  }></div>`;
let shots = [],
  shotTitle = '',
  at = 0;
const show = (i) => {
  at = (i + shots.length) % shots.length;
  li.classList.remove('flip');
  void li.offsetWidth;
  li.classList.add('flip');
  li.src = safeUrl(shots[at]);
  li.alt = `${shotTitle} — photo ${at + 1} of ${shots.length}`;
};

function open_(p, i, isPost) {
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
                `<button aria-label="View photo ${k + 1} of ${photos.length}"><img src="${esc(safeUrl(s))}" alt="${esc(p.title)} — photo ${k + 1}"></button>`
            )
            .join('')}</div>`
        : ''
    }</div>`;
  db.querySelectorAll('.cards button').forEach(
    (b, n) =>
      (b.onclick = () => {
        shots = photos;
        shotTitle = p.title || 'Blog post';
        lb.showModal();
        show(n);
      })
  );
  d.showModal();
  d.scrollTop = 0;
}

function fill(list, box, isPost) {
  list.forEach((p, i) => {
    const c = document.createElement('button');
    c.className = 'card';
    c.innerHTML = ban(p, i) + `<h3>${esc(p.title)}</h3>`;
    c.onclick = () => open_(p, i, isPost);
    box.appendChild(c);
  });
}

async function load(url, box, isPost) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  fill(await res.json(), box, isPost);
}

load('content/projects.json', rail, false);
load('content/posts.json', blog, true);

x.onclick = () => d.close();
lx.onclick = () => lb.close();
nx.onclick = li.onclick = () => show(at + 1);
lb.addEventListener('keydown', (e) => {
  if (!shots.length) return;
  if (e.key === 'ArrowRight') show(at + 1);
  if (e.key === 'ArrowLeft') show(at - 1);
});
for (const el of [d, lb]) el.addEventListener('click', (e) => e.target === el && el.close());
