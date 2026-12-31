// Builds the static site: node build.mjs  ->  docs/
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = import.meta.dirname;
const out = path.join(root, 'docs');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, 'content', p), 'utf8'));
const site = read('site.json');
const timeline = read('timeline.json');
const mapDots = read('map.json');
const groups = fs.readdirSync(path.join(root, 'content/groups')).filter((f) => f.endsWith('.json'))
  .map((f) => read('groups/' + f)).sort((a, b) => a.order - b.order);

// Version tag so browsers fetch new styles and scripts right after an update
const version = createHash('sha1').update(['assets/style.css', 'assets/app.js', 'build.mjs'].map((f) => fs.readFileSync(path.join(root, f))).join('') + JSON.stringify([site, groups])).digest('hex').slice(0, 8);
// Styles are written into every page: a page kept by the browser then never meets newer styles
const css = fs.readFileSync(path.join(root, 'assets/style.css'), 'utf8');
const styles = (up) => `<style>${css.replaceAll('url(fonts/', `url(${up}assets/fonts/`)}</style>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const links = (s) => esc(s).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
const autolink = (s) => esc(s).replace(/https?:\/\/[^\s<]+?(?=[).,;]*(\s|$))/g, (u) => `<a href="${u}" rel="noopener">${u}</a>`);
const pad = (n) => String(n).padStart(2, '0');
const by = (list, key) => Map.groupBy(list, key);

const flagVi = '<svg viewBox="0 0 25 25" aria-hidden="true"><path fill="#c4483c" d="M0 0h25v25H0z"/><path fill="#f3b73f" d="m12.500 5 1.800 5.300h5.600l-4.500 3.300 1.700 5.400-4.600-3.300L7.900 19l1.700-5.400-4.500-3.300h5.600z"/></svg>';
const flagEn = '<svg viewBox="0 0 25 25" aria-hidden="true"><path fill="#2e3092" d="M0 0h25v25H0z"/><path stroke="#fff" stroke-width="4" d="m0 0 25 25M25 0 0 25"/><path stroke="#c4483c" stroke-width="1.500" d="m0 0 25 25M25 0 0 25"/><path stroke="#fff" stroke-width="7" d="M12.500 0v25M0 12.500h25"/><path stroke="#c4483c" stroke-width="4" d="M12.500 0v25M0 12.500h25"/></svg>';

function page({ lang, file, title, active, body, cls = '', image, up = '../' }) {
  const t = site[lang];
  const other = lang === 'vi' ? 'en' : 'vi';
  const inner = file.startsWith('groups/') ? '../' : '';
  const nav = (key, href) => `<li><a href="${inner}${href}"${active === key ? ' aria-current="page"' : ''}>${t.menu[key]}</a></li>`;
  const lng = (l, name, flag) => `<a href="${up}${l}/${file}" lang="${l}" hreflang="${l}" title="${name}" aria-label="${name}"${l === lang ? ' aria-current="true"' : ''}>${flag}</a>`;
  const url = (l) => `${site.baseUrl}/${l}/${file === 'index.html' ? '' : file}`;
  const fullTitle = title ? `${title} | ${t.siteName}` : t.siteName;
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(t.description)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(t.description)}">
${image ? `<meta property="og:image" content="${site.baseUrl}/assets/images/${image}.webp">\n` : ''}<link rel="canonical" href="${url(lang)}">
<link rel="alternate" hreflang="${lang}" href="${url(lang)}">
<link rel="alternate" hreflang="${other}" href="${url(other)}">
<link rel="icon" href="${up}assets/favicon.svg" type="image/svg+xml">
${styles(up)}
<script>document.documentElement.classList.add('js')</script>
</head>
<body class="${cls}">
<a class="skip" href="#main">${t.labels.skip}</a>
<header class="top">
<nav aria-label="Menu"><ul class="menu">
${nav('about', 'about.html')}
${nav('resource', 'resource.html')}
${nav('groups', 'index.html')}
</ul></nav>
<div class="tools">
<div class="search" role="search">
<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="14" cy="10" r="8"/><path d="m8 16-6 6"/></svg>
<input type="search" id="q" aria-label="${t.labels.search}" placeholder="${t.labels.search}" autocomplete="off" data-root="${inner}" data-empty="${t.labels.noResults}">
<ul id="results" hidden></ul>
</div>
<div class="langs">${lng('vi', 'Tiếng Việt', flagVi)}${lng('en', 'English', flagEn)}</div>
</div>
</header>
<main id="main">
${body}
</main>
<script src="${up}assets/search-${lang}.js?v=${version}" defer></script>
<script src="${up}assets/app.js?v=${version}" defer></script>
</body>
</html>
`;
}

const square = (g, lang) => {
  const t = g[lang];
  return `<li><a class="sq" href="groups/${g.slug}.html"><span class="sq-name">${esc(t.name)}</span><img src="../assets/images/${g.images[0].file}-t.webp" width="320" height="320" alt=""></a></li>`;
};
const columns = (entries, lang) => `<div class="cols">${entries.map(([k, list]) =>
  `<section class="col"><h3>${k}</h3><ul>${list.map((g) => square(g, lang)).join('')}</ul></section>`).join('')}</div>`;

function home(lang) {
  const t = site[lang];
  const byYear = [...by(groups, (g) => g.year)].sort((a, b) => a[0] - b[0]);
  const letter = (g) => g[lang].name.replace(/^The /, '').normalize('NFD')[0].toUpperCase();
  const key = (g) => g[lang].name.replace(/^The /, '');
  const sorted = [...groups].sort((a, b) => key(a).localeCompare(key(b), lang));
  const byLetter = [...by(sorted, letter)].sort((a, b) => a[0].localeCompare(b[0]));
  const city = (c) => `<section class="city ${c}"><h3>${t.cities[c]}</h3><ul>${groups.filter((g) => g.cities.includes(c)).map((g) => square(g, lang)).join('')}</ul></section>`;
  const map = `<svg class="map" viewBox="750 165 280 595" aria-hidden="true">${mapDots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r ? 11.500 : 5.700}"${r ? ' class="hot"' : ''}/>`).join('')}</svg>`;
  // The picture itself is the link to the project's page
  const pic = (p, cls, inner) => `<a class="pic ${cls}" href="${p.links[0][1]}" aria-label="${esc(`${p.name}: ${t.labels.source}`)}" title="${t.labels.source}">${inner}<svg class="go" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10"/></svg></a>`;
  const visual = (p) => {
    if (p.visual === 'groups') return pic(p, 'mosaic', groups.map((g) => `<img src="../assets/images/${g.images[0].file}-t.webp" width="320" height="320" alt="">`).join(''));
    if (p.visual === 'logo') return pic(p, 'emblem', '<img src="../assets/logo.svg" width="260" height="260" alt="">');
    if (p.visual === 'group') {
      const im = groups.find((x) => x.slug === p.group).images[0];
      return `<figure>${pic(p, 'photo-link', `<img src="../assets/images/${im.file}.webp" width="${im.width}" height="${im.height}" alt="">`)}<figcaption>${caption(im.caption[lang])}</figcaption></figure>`;
    }
    return '';
  };
  // Text links only for what no picture leads to
  const more = (p) => {
    const list = p.links.filter(([k]) => k !== 'source' || !p.visual).map(([k, u]) => `<a href="${u}">${t.labels[k]}</a>`);
    if (p.group) list.push(`<a href="groups/${p.group}.html">${esc(groups.find((g) => g.slug === p.group)[lang].name)}</a>`);
    return list.length ? `<p class="more">${list.join('')}</p>` : '';
  };
  const videoId = (url) => new URL(url).searchParams.get('v');
  const video = (v) => `<li><a href="${v.url}"><span class="thumb"><img src="https://i.ytimg.com/vi/${videoId(v.url)}/mqdefault.jpg" srcset="https://i.ytimg.com/vi/${videoId(v.url)}/mqdefault.jpg 320w, https://i.ytimg.com/vi/${videoId(v.url)}/maxresdefault.jpg 1280w" sizes="(min-width: 900px) 260px, 45vw" width="320" height="180" alt="" referrerpolicy="no-referrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg><small>${v.minutes} ${t.labels.minutes}</small></span>${esc(v.title)}</a></li>`;
  const project = (p) => `<article class="project${p.videos ? ' talks' : ''}"><div class="about"><h4><a href="${p.links[0][1]}">${esc(p.name)}</a></h4>
<p class="lead">${esc(p.about)}</p>
<dl>${p.curators ? `<dt>${p.curators.includes(',') ? t.labels.curators : t.labels.curator}</dt><dd>${esc(p.curators)}</dd>` : ''}<dt>${t.labels.place}</dt><dd>${esc(p.place)}</dd></dl>
${more(p)}</div>
${p.videos ? `<div class="videos"><h5>${t.labels.videos}</h5><ol>${p.videos.map(video).join('')}</ol></div>` : visual(p)}</article>`;
  // Every year from the first project to the last sits on the line; years without a project get a small dot
  const first = Math.min(...t.projects.map((p) => p.year)), last = Math.max(...t.projects.map((p) => p.year));
  const entries = Array.from({ length: last - first + 1 }, (_, n) => first + n).flatMap((y) => {
    const list = t.projects.filter((p) => p.year === y);
    return list.length ? list.map((p, n) => `<li class="entry"><div class="when">${n ? `<span class="vh">${y}</span>` : `<h3>${y}</h3>`}<p>${esc(p.dates.replace(/[/ ]\d{4}$/, ''))}</p></div><span class="dot" aria-hidden="true"></span>${project(p)}</li>`) : [`<li class="entry gap" aria-hidden="true"><div class="when">${y}</div><span class="dot"></span></li>`];
  });
  const projects = `<ol class="projects">${entries.join('')}</ol>`;
  const views = { time: columns(byYear, lang), alpha: columns(byLetter, lang), geo: `<div class="geo">${city('hanoi')}${map}${city('hue')}${city('hcmc')}</div>`, projects };
  const body = `<h1 class="vh">${t.siteName}: ${t.menu.groups}</h1>
<div class="views">
${Object.entries(views).map(([k, html]) => `<section class="view" id="${k}" aria-labelledby="tab-${k}"><h2 class="view-title">${t.tabs[k]}</h2>${html}</section>`).join('\n')}
</div>
<nav class="tabs" aria-label="${t.menu.groups}">${Object.entries(t.tabs).map(([k, n]) => `<a id="tab-${k}" href="#${k}">${n}</a>`).join('')}</nav>`;
  return page({ lang, file: 'index.html', active: 'groups', cls: 'home', body });
}

const caption = (text) => {
  const m = text.match(/^(.*?)\s*(\((?:Photo|Photograph|Ảnh)[^()]*\))\s*$/s);
  return m ? `${esc(m[1])}<br>${esc(m[2])}` : esc(text);
};
const labelled = (s) => {
  const m = s.match(/^((?:Core members|Members|Thành viên(?: chính)?|Các thành viên|North|South|Phía Bắc|Phía Nam)):\s*(.*)$/s);
  return m ? `<p><b>${m[1]}:</b> ${esc(m[2])}</p>` : `<p>${esc(s)}</p>`;
};

function group(g, i, lang) {
  const t = site[lang], L = t.labels, d = g[lang];
  const prev = groups[(i + groups.length - 1) % groups.length], next = groups[(i + 1) % groups.length];
  const fig = (im, n, lead) => `<figure><div class="frame"><img src="../../assets/images/${im.file}.webp" width="${im.width}" height="${im.height}" alt="${esc(`${d.name}, ${L.photo.toLowerCase()} ${n + 1}`)}"${lead ? '' : ' loading="lazy"'}></div><figcaption>${caption(im.caption[lang])}${d.credit ? `<br>${esc(d.credit)}` : ''}</figcaption></figure>`;
  const quotes = d.quotes.map((q) => `<blockquote>${q.text.map((p) => `<p>${esc(p)}</p>`).join('')}<footer>${esc(q.author)}</footer></blockquote>`).join('');
  const body = `<article class="panel" data-prev="${prev.slug}.html" data-next="${next.slug}.html">
<a class="close" href="../index.html" aria-label="${L.close}" title="${L.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 16 16M20 4 4 20"/></svg></a>
<p class="side" aria-hidden="true">${esc(d.name)}</p>
<div class="slide first">${fig(g.images[0], 0, true)}
<div class="text" tabindex="0"><h1>${esc(d.title)}</h1>
<div class="facts">${d.location ? `<p>${esc(d.location)}</p>` : ''}<p>${L.established} ${esc(d.established)}</p>${d.disbanded ? `<p>${L.disbanded} ${esc(d.disbanded)}</p>` : ''}</div>
<div class="info">${d.info.map(labelled).join('')}</div>
${quotes}</div></div>
${g.images.slice(1).map((im, n) => `<div class="slide photo">${fig(im, n + 1)}</div>`).join('\n')}
<div class="arrows"><button type="button" class="prev" aria-label="${L.prev}"></button><span class="count" aria-live="polite"></span><button type="button" class="next" aria-label="${L.next}"></button></div>
</article>
<nav class="siblings" aria-label="${t.menu.groups}"><a href="${prev.slug}.html"><span>${L.prevGroup}</span>${esc(prev[lang].name)}</a><a href="${next.slug}.html"><span>${L.nextGroup}</span>${esc(next[lang].name)}</a></nav>`;
  return page({ lang, file: `groups/${g.slug}.html`, title: d.name, active: '', cls: 'group', body, image: g.images[0].file, up: '../../' });
}

function about(lang) {
  const t = site[lang];
  const body = `<article class="prose"><h1>${t.menu.about}</h1>
${t.about.map((p) => `<p>${links(p)}</p>`).join('\n')}
${t.aboutQuote.length ? `<blockquote>${t.aboutQuote.map((p) => `<p>${esc(p)}</p>`).join('')}<footer>${links(t.aboutSource)}</footer></blockquote>` : ''}
</article>`;
  return page({ lang, file: 'about.html', title: t.menu.about, active: 'about', body });
}

function resource(lang) {
  const t = site[lang], L = t.labels;
  const body = `<article class="resource"><img class="knot" src="../assets/knot.svg" width="1128" height="226" alt="">
<h1 class="vh">${t.menu.resource}</h1>
<p>${esc(t.resourceIntro)}</p>
<div class="essays">
${t.essays.map((e) => `<section><h2>${esc(e.title)}</h2><p>${esc(e.author)}</p><p>${esc(e.text)}</p><p><a href="../assets/docs/${e.file}">${L.pdf}</a></p></section>`).join('\n')}
<section><h2>${L.timeline}</h2><p>${esc(t.timelineText)}</p><p><a href="timeline.html">${L.viewTimeline}</a></p></section>
</div></article>`;
  return page({ lang, file: 'resource.html', title: t.menu.resource, active: 'resource', body });
}

function timelinePage(lang) {
  const t = site[lang], L = t.labels, years = timeline[lang];
  const founded = (y) => {
    const list = groups.filter((g) => g.year === y);
    return list.length ? `<div class="founded"><p>${L.founded}</p><ul>${list.map((g) => `<li><a href="groups/${g.slug}.html"><img src="../assets/images/${g.images[0].file}-t.webp" width="320" height="320" alt="" loading="lazy"><span>${esc(g[lang].name)}</span></a></li>`).join('')}</ul></div>` : '';
  };
  const body = `<article class="timeline"><header><h1>${L.timeline}</h1><p>${esc(t.timelineText)} <a href="../assets/docs/${t.timelineFile}">${L.timelinePdf}</a></p></header>
<nav class="years" aria-label="${L.years}">${years.map((y) => `<a href="#y${y.year}">${y.year}</a>`).join('')}</nav>
<div class="events">${years.map((y) => `<section id="y${y.year}"><h2>${y.year}</h2><div>${y.items.map((s) => `<p>${autolink(s)}</p>`).join('')}${founded(y.year)}</div></section>`).join('\n')}</div></article>`;
  return page({ lang, file: 'timeline.html', title: L.timeline, active: 'resource', body });
}

const landing = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tinh thần bằng hữu | Spirit of Friendship</title>
<meta name="description" content="${esc(site.vi.description)}">
<link rel="canonical" href="${site.baseUrl}/">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
${styles('')}
</head>
<body class="landing">
<main>
<h1><img src="assets/logo.svg" width="420" height="420" alt="Spirit of Friendship, Tinh thần bằng hữu"></h1>
<nav><a href="vi/index.html" lang="vi">Tiếng Việt</a><a href="en/index.html" lang="en">English</a></nav>
</main>
</body>
</html>
`;

const write = (p, s) => {
  const f = path.join(out, p);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, s);
};
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(path.join(root, 'assets'), path.join(out, 'assets'), { recursive: true });
write('index.html', landing);
const urls = [''];
for (const lang of ['vi', 'en']) {
  write(`${lang}/index.html`, home(lang));
  write(`${lang}/about.html`, about(lang));
  write(`${lang}/resource.html`, resource(lang));
  write(`${lang}/timeline.html`, timelinePage(lang));
  groups.forEach((g, i) => write(`${lang}/groups/${g.slug}.html`, group(g, i, lang)));
  urls.push(`${lang}/`, ...['about', 'resource', 'timeline'].map((p) => `${lang}/${p}.html`), ...groups.map((g) => `${lang}/groups/${g.slug}.html`));
  const index = groups.map((g) => ({
    n: g[lang].name, u: `groups/${g.slug}.html`, i: `${g.year}, ${g.cities.map((c) => site[lang].cities[c]).join(' + ')}`,
    k: [g.vi.name, g.en.name, g.vi.title, g.vi.location, ...g.vi.info, ...g.en.info, ...g[lang].quotes.map((q) => q.author)].join(' '),
  }));
  write(`assets/search-${lang}.js`, `window.SOF_INDEX=${JSON.stringify(index)};\n`);
}
write('.nojekyll', '');
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${site.baseUrl}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Built ${urls.length} pages for ${pad(groups.length)} groups into docs/`);
