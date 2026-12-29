import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SITE_URL = 'https://portfolio-rose-rho-95.vercel.app';

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const safeUrl = (u = '') => {
  const s = String(u).trim();
  if (!s) return '';
  if (/^(https?:|data:|mailto:)/i.test(s)) return s;
  return encodeURI(s.replace(/^\/+/, ''))
    .replace(/'/g, '%27')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29');
};

const readJson = (rel) => {
  const fp = path.join(ROOT, rel);
  if (!fs.existsSync(fp)) return [];
  const data = JSON.parse(fs.readFileSync(fp, 'utf8'));
  return Array.isArray(data) ? data : [];
};

const isPlaceholder = (s = '') => {
  const t = String(s).trim();
  return !t || (t.startsWith('[') && t.endsWith(']'));
};

const renderBanner = (item, i) => {
  const color = i % 2 ? 'gold' : 'blue';
  const img = item.banner
    ? `<img src="${esc(safeUrl(item.banner))}" alt="" loading="lazy" decoding="async">`
    : '';
  return `<div class="ban tex ${color}" aria-hidden="true">${img}</div>`;
};

const renderCard = (item, i, kind) => {
  const isPost = kind === 'post';
  const title = item.title || (isPost ? 'Post' : 'Project');
  const text = String(item.text || '').trim().split(/\s+/).filter(Boolean).slice(0, 100).join(' ');
  const dateHtml =
    isPost && item.date
      ? `<time class="card-date" datetime="${esc(item.date)}">${esc(item.date)}</time>`
      : '';
  const linkHtml = item.link
    ? `<a class="card-link" href="${esc(item.link)}" target="_blank" rel="noopener">View project</a>`
    : '';
  const thumbsHtml = '';

  return `<article class="card" data-kind="${kind}" data-idx="${i}">
            <button class="card-open" type="button" aria-label="Open details for ${esc(title)}">
              ${renderBanner(item, i)}
              <h3>${esc(title)}</h3>
            </button>
            ${dateHtml}
            ${text ? `<p class="card-desc">${esc(text)}</p>` : ''}
            ${thumbsHtml}
            ${linkHtml}
          </article>`;
};

const replaceBlock = (html, name, inner) => {
  const re = new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(<!-- ${name}:END -->)`);
  if (!re.test(html)) throw new Error(`Missing marker block: ${name}`);
  return html.replace(re, `$1${inner}$2`);
};

const projects = readJson('content/projects.json').filter((p) => p && !isPlaceholder(p.title));
const posts = readJson('content/posts.json').filter(
  (p) => p && !isPlaceholder(p.title) && !isPlaceholder(p.text)
);

const indexPath = path.join(ROOT, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

const projectsHtml = projects.length
  ? '\n          ' + projects.map((p, i) => renderCard(p, i, 'project')).join('\n          ') + '\n          '
  : '';

const blogNavHtml = posts.length ? '<a href="#stories">blog</a>' : '';

const blogSectionHtml = posts.length
  ? `\n    <section id="stories"><h2 class="band tex blue">Blog</h2><div class="rail-wrap"><button class="rail-btn prev" type="button" aria-label="Scroll blog posts left" data-target="blog">‹</button><div class="rail" id="blog">\n          ${posts
      .map((p, i) => renderCard(p, i, 'post'))
      .join('\n          ')}\n        </div><button class="rail-btn next" type="button" aria-label="Scroll blog posts right" data-target="blog">›</button></div></section>\n    `
  : '';

html = replaceBlock(html, 'PROJECTS', projectsHtml);
html = replaceBlock(html, 'BLOG-NAV', blogNavHtml);
html = replaceBlock(html, 'BLOG-SECTION', blogSectionHtml);

fs.writeFileSync(indexPath, html, 'utf8');

// Generate sitemap.xml (include lastmod only from real post dates, never invented)
const postDates = posts
  .map((p) => String(p.date || '').trim())
  .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
  .sort();
const lastmod = postDates.length ? `\n    <lastmod>${postDates[postDates.length - 1]}</lastmod>` : '';
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/</loc>${lastmod}
  </url>
</urlset>
`;
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), sitemap, 'utf8');

console.log(`Built index.html (${projects.length} projects, ${posts.length} real blog posts) and sitemap.xml.`);
