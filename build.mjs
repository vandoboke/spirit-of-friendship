// Builds the static site: node build.mjs  ->  docs/
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = import.meta.dirname;
const out = path.join(root, 'docs');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, 'content', p), 'utf8'));
const site = read('site.json');
const timeline = read('timeline.json');
const timelineLinks = read('timeline-links.json');
const photos = read('photos.json');
const mapDots = read('map.json');
const groups = fs.readdirSync(path.join(root, 'content/groups')).filter((f) => f.endsWith('.json'))
  .map((f) => read('groups/' + f)).sort((a, b) => a.order - b.order);

// Version tag so browsers fetch new styles and scripts right after an update
const version = createHash('sha1').update(['assets/style.css', 'assets/app.js', 'build.mjs'].map((f) => fs.readFileSync(path.join(root, f))).join('') + JSON.stringify([site, groups, photos])).digest('hex').slice(0, 8);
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

const foot = '<footer class="foot"><p lang="en">© 2017–2026 Spirit of Friendship</p></footer>';

function page({ lang, file, title, active, body, cls = '', image, up = '../'}) {
  const t = site[lang];
  const other = lang === 'vi' ? 'en' : 'vi';
  const inner = file.includes('/') ? '../' : '';
  // The asterisk beside Artist groups opens the criteria
  const note = `<details class="criteria"><summary aria-label="${esc(t.criteria.title)}" title="${esc(t.criteria.title)}">(*)</summary><div><h2>(*) ${esc(t.criteria.title)}</h2><ul>${t.criteria.items.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div></details>`;
  const nav = (key, href) => `<li><a href="${inner}${href}"${active === key ? ` aria-current="${inner ? 'true' : 'page'}"` : ''}>${t.menu[key]}</a>${key === 'groups' && file === 'index.html' ? note : ''}</li>`;
  // The version tag keeps the browser from showing an older copy of the other language
  const lng = (l, name, flag) => `<a href="${up}${l}/${file}?v=${version}" lang="${l}" hreflang="${l}" title="${name}" aria-label="${name}"${l === lang ? ' aria-current="true"' : ''}>${flag}</a>`;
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
<link rel="icon" href="${up}assets/favicon.svg?v=2" type="image/svg+xml">
${styles(up)}
<script>document.documentElement.classList.add('js')</script>
<script type="speculationrules">{"prerender":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/*.pdf"}},{"not":{"href_matches":"/*.webp"}}]},"eagerness":"moderate"}]}</script>
</head>
<body class="${cls}">
<a class="skip" href="#main">${t.labels.skip}</a>
<header class="top">
<nav aria-label="Menu"><ul class="menu">
${nav('about', 'about.html')}
${nav('resource', 'resource.html')}
${nav('groups', 'index.html')}
${nav('projects', 'projects.html')}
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
${foot}
<script src="${up}assets/search-${lang}.js?v=${version}" defer></script>
<script src="${up}assets/app.js?v=${version}" defer></script>
</body>
</html>
`;
}

const bySlug = (s) => groups.find((g) => g.slug === s);
const videoId = (url) => new URL(url).searchParams.get('v');
const frame = (url) => { const u = `https://i.ytimg.com/vi/${videoId(url)}/`; return `<img src="${u}mqdefault.jpg" srcset="${u}mqdefault.jpg 320w, ${u}maxresdefault.jpg 1280w" sizes="(min-width: 900px) 340px, 90vw" width="320" height="180" alt="" referrerpolicy="no-referrer">`; };
const square = (g, lang, year) => {
  const t = g[lang];
  return `<li><a class="sq" href="groups/${g.slug}.html"><span class="sq-name">${year ? `<small>${year}</small> ` : ''}${esc(t.name)}</span><img src="../assets/images/${g.images[0].file}-t.webp" data-big="${big(g.images[0])}" width="320" height="320" alt=""></a></li>`;
};
const columns = (entries, lang, years) => `<div class="cols">${entries.map(([k, list]) =>
  `<section class="col"><h3>${k}</h3><ul>${list.map((g) => square(g, lang, years && k)).join('')}</ul></section>`).join('')}</div>`;

function home(lang) {
  const t = site[lang];
  const byYear = [...by(groups, (g) => g.year)].sort((a, b) => a[0] - b[0]);
  const letter = (g) => g[lang].name.replace(/^The /, '').normalize('NFD')[0].toUpperCase();
  const key = (g) => g[lang].name.replace(/^The /, '');
  const sorted = [...groups].sort((a, b) => key(a).localeCompare(key(b), lang));
  const byLetter = [...by(sorted, letter)].sort((a, b) => a[0].localeCompare(b[0]));
  const city = (c) => `<section class="city ${c}"><h3>${t.cities[c]}</h3><ul>${groups.filter((g) => g.cities.includes(c)).map((g) => square(g, lang)).join('')}</ul></section>`;
  const map = `<svg class="map" viewBox="750 165 280 595" aria-hidden="true">${mapDots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r ? 11.500 : 5.700}"${r ? ' class="hot"' : ''}/>`).join('')}</svg>`;
  const views = { time: columns(byYear, lang, true), alpha: columns(byLetter, lang), geo: `<div class="geo">${city('hanoi')}${map}${city('hue')}${city('hcmc')}</div>` };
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
// The file a group page opens with, named on its thumbnail so that app.js can load it ahead
const big = (im) => `${im.file}${im.width > 1200 ? '-m' : ''}.webp`;

function group(g, i, lang) {
  const t = site[lang], L = t.labels, d = g[lang];
  const prev = groups[(i + groups.length - 1) % groups.length], next = groups[(i + 1) % groups.length];
  const fig = (im, n, lead) => `<figure><div class="hold" style="--ratio: ${(im.width / im.height).toFixed(4)}"><div class="frame"><img src="../../assets/images/${im.file}.webp"${im.width > 1200 ? ` srcset="../../assets/images/${im.file}-m.webp 1200w, ../../assets/images/${im.file}.webp ${im.width}w" sizes="(min-width: 900px) ${lead ? 38 : 50}vw, 90vw"` : ''} width="${im.width}" height="${im.height}" alt="${esc(`${d.name}, ${L.photo.toLowerCase()} ${n + 1}`)}"${lead ? ' fetchpriority="high"' : ' loading="lazy"'}></div></div><figcaption>${caption(im.caption[lang])}${d.credit ? `<br>${esc(d.credit)}` : ''}</figcaption></figure>`;
  const quotes = d.quotes.map((q) => `<blockquote>${q.text.map((p) => `<p>${esc(p)}</p>`).join('')}<footer>${esc(q.author)}</footer></blockquote>`).join('');
  const body = `<article class="panel" data-prev="${prev.slug}.html" data-next="${next.slug}.html">
<a class="close" href="../index.html" aria-label="${L.close}" title="${L.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 16 16M20 4 4 20"/></svg></a>
<p class="side" aria-hidden="true">${esc(d.name)}</p>
<div class="slide first">${fig(g.images[0], 0, true)}
<div class="text" tabindex="0"><h1>${esc(d.title)}</h1>
<dl class="facts">${[['location', d.location], ['established', [d.established]], ['members', d.members], ['status', d.status ? [d.status].flat() : []]].filter(([, v]) => v.length).map(([k, v]) => `<div><dt>${L[k]}:</dt> ${v.map((x) => `<dd${x[0] === '*' ? ' class="part"' : ''}>${esc(x).replace(/\*(.+?)\*/g, '<em>$1</em>')}</dd>`).join(' ')}</div>`).join('')}</dl>
${d.notes.length ? `<div class="info">${d.notes.map((n) => `<p>${esc(n)}</p>`).join('')}</div>` : ''}
${quotes}</div></div>
${g.images.slice(1).map((im, n) => `<div class="slide photo">${fig(im, n + 1)}</div>`).join('\n')}
<div class="arrows"><button type="button" class="prev" aria-label="${L.prev}"></button><span class="count" aria-live="polite"></span><button type="button" class="next" aria-label="${L.next}"></button></div>
</article>`;
  return page({ lang, file: `groups/${g.slug}.html`, title: d.name, active: '', cls: 'group', body, image: g.images[0].file, up: '../../' });
}

function projectList(lang) {
  const t = site[lang];
  const thumb = (p) => {
    const n = p.thumb || '01', f = `../assets/images/projects/${p.slug}-${n}`;
    return `<span class="tile"><img src="${f}-t.webp" srcset="${f}-t.webp 600w, ${f}.webp ${photos[p.slug][n - 1][0]}w" sizes="(min-width: 900px) 246px, 170px" width="600" height="400" alt=""></span>`;
  };
  const projects = `<ol class="projects">${t.projects.map((p, n) => `<li class="entry"><div class="when"><p class="y">${p.year}</p><p>${esc(p.dates.replace(/[/ ]\d{4}$/, ''))}</p></div><span class="dot" aria-hidden="true"></span><div class="about"><h2><a href="projects/${p.slug}.html?v=${version}">${esc(p.name)}</a></h2><p>${esc(p.about)}</p><p class="at">${esc(p.place)}</p></div>${thumb(p)}</li>`).join('')}</ol>`;
  return page({ lang, file: 'projects.html', title: t.menu.projects, active: 'projects', cls: 'list', body: `<h1 class="vh">${t.menu.projects}</h1>\n${projects}`, image: `projects/${t.projects[0].slug}-01` });
}

function projectPage(p, i, lang) {
  const t = site[lang], L = t.labels, all = t.projects;
  const row = (k, v) => (v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : '');
  const shot = (key, n, alt) => {
    const [w, h] = photos[key][n], f = `../../assets/images/projects/${key}-${pad(n + 1)}`;
    return { full: `${f}.webp`, big: `<img src="${f}.webp" width="${w}" height="${h}" alt="${esc(alt)}">`, small: `<img src="${f}-t.webp" width="600" height="400" alt="${esc(alt)}" loading="lazy">` };
  };
  const gallery = (key, name) => `<ul class="shots">${photos[key].map((_, n) => { const s = shot(key, n, `${name}, ${L.photo.toLowerCase()} ${n + 1}`); return `<li><a href="${s.full}">${s.small}</a></li>`; }).join('')}</ul>`;
  // A set longer than its row slides sideways
  const carousel = (key, name) => (photos[key].length > 4 ? `<div class="reel">${gallery(key, name)}<div class="arrows"><button type="button" class="prev" aria-label="${L.prevPhoto}"></button><button type="button" class="next" aria-label="${L.nextPhoto}"></button></div></div>` : gallery(key, name));
  const player = (url, title, still = frame(url)) => `<a class="play" href="${url}" data-video="${videoId(url)}" aria-label="${esc(`${L.play}: ${title}`)}">${still}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg></a>`;
  // An animated picture, with a still one for people who ask for less motion
  const moving = (key, name) => `<picture class="tile motion"><source media="(prefers-reduced-motion: reduce)" srcset="../../assets/images/projects/${key}-still.webp"><img src="../../assets/images/projects/${key}-motion.webp" width="720" height="400" alt="${esc(name)}" loading="lazy"></picture>`;
  // Every program is a row: picture or video on the left, words on the right. The talks within one sit two by two below it, each with its name and speakers above its picture
  const program = (v, talk) => {
    const media = v.url ? player(v.url, v.name, v.still ? shot(v.still, 0, '').small : undefined) : v.motion ? moving(v.motion, v.name) : `<span class="tile">${shot(v.photos, 0, v.name).small}</span>`;
    const head = `<p class="time">${esc(v.when)}</p><h3>${esc(v.name)}</h3>`, people = v.people ? `<p class="people">${esc(v.people)}</p>` : '', about = `${v.text ? `<p>${esc(v.text)}</p>` : ''}${v.photos ? carousel(v.photos, v.name) : ''}`;
    if (talk === true) return `<li${v.id ? ` id="${v.id}"` : ''}><div>${head}${people}</div>${media}<div>${about}</div></li>`;
    const row = `<li${v.id ? ` id="${v.id}"` : ''}><div>${media}</div><div>${head}${people}${about}</div></li>`;
    return row + (v.talks ? `<li class="talks"><ol>${v.talks.map((k) => program(k, true)).join('')}</ol></li>` : '');
  };
  const poster = p.poster && `../../assets/images/projects/${p.poster.file}`;
  const lead = poster
    ? `<a class="lead poster" href="${poster}"><img src="${poster}" width="${p.poster.width}" height="${p.poster.height}" alt="Poster: ${esc(p.name)}"></a>`
    : `<a class="lead" href="${shot(p.slug, 0, '').full}">${shot(p.slug, 0, `${p.name}, ${L.photo.toLowerCase()} 1`).big}</a>`;
  const story = (list) => `<div class="story">${list.map((s) => `<p${s.startsWith('**') ? ' class="sub"' : ''}>${esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')}</p>`).join('')}</div>`;
  // The text goes on from under the facts to under the picture: cut it where the two columns come out closest in height
  const lines = (list, chars) => list.reduce((n, s) => n + Math.ceil(s.length / chars) * 25 + 14, 0);
  const facts = [p.dates, p.opening, p.place, p.directors, p.curators, p.assistants, p.artists, p.organisers, p.partners, p.thanks, p.sponsors].filter(Boolean).reduce((n, s) => n + 10 + Math.ceil(s.length / 58) * 20, 0);
  const picture = poster ? 400 * p.poster.height / p.poster.width : 255;
  const gap = (k) => Math.abs(facts + lines(p.text.slice(0, k), 62) - picture - lines(p.text.slice(k), 49));
  const cut = p.text.map((_, k) => k).slice(1).reduce((a, k) => (gap(k) < gap(a) ? k : a), 1);
  const body = `<article class="work">
<a class="close" href="../projects.html?v=${version}" aria-label="${L.closeProject}" title="${L.closeProject}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 16 16M20 4 4 20"/></svg></a>
<header><p class="year">${p.year}</p><h1>${esc(p.name)}</h1></header>
<div class="sheet"><div><dl${p.directors ? ' class="wide"' : ''}>${row(L.date, p.dates + (p.hours ? `, ${p.hours}` : ''))}${row(L.opening, p.opening)}${row(L.place, p.place)}${row(L.directors, p.directors)}${row(p.curators?.includes(',') ? L.curators : L.curator, p.curators)}${row(L.assistants, p.assistants)}${row(L.artists, p.artists)}${row(L.organisers, p.organisers)}${row(L.partners, p.partners)}${row(L.thanks, p.thanks)}${row(L.sponsors, p.sponsors)}</dl>
${story(p.text.slice(0, cut))}</div>
<div><figure>${lead}</figure>
${story(p.text.slice(cut))}</div></div>
${p.team ? `<p class="team"><b>${esc(p.team.title)}</b><br>${p.team.roles.map(([k, v]) => `<span>${esc(k)}:</span> ${esc(v)}`).join(' | ')}</p>` : ''}
<section class="install"><h2>${L.install}</h2>${gallery(p.slug, p.name)}</section>
${p.programs ? `<section><h2>${L.programs}</h2><ol class="programs">${p.programs.map((v) => program(v)).join('')}</ol></section>` : ''}
${p.groups ? `<section><h2>${(p.groups.length === 1 && L.takingOne) || L.taking}</h2><ul class="faces">${p.groups.map((s) => `<li><a href="../groups/${s}.html"><img src="../../assets/images/${bySlug(s).images[0].file}-t.webp" data-big="${big(bySlug(s).images[0])}" width="320" height="320" alt="" loading="lazy"><span>${esc(bySlug(s)[lang].name)}</span></a></li>`).join('')}</ul></section>` : ''}
${p.essays ? `<section><h2>${L.essays}</h2><ul class="papers">${t.essays.filter((e) => e.file).map((e) => `<li><a href="../../assets/docs/${e.file}">${esc(e.title)}</a><span>${esc(e.author)}</span></li>`).join('')}</ul></section>` : ''}
<section class="sources"><h2>${p.sourceTitle || L.source}</h2><ul>${p.sources.map((s) => `<li><a href="${s.url}" rel="noopener">${esc(s.name)}</a></li>`).join('')}</ul></section>
</article>
<dialog class="viewer" aria-label="${L.photo}"><img alt=""><button type="button" class="shut" aria-label="${L.closePhoto}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 4 16 16M20 4 4 20"/></svg></button><div class="arrows"><button type="button" class="prev" aria-label="${L.prevPhoto}"></button><span class="count" aria-live="polite"></span><button type="button" class="next" aria-label="${L.nextPhoto}"></button></div></dialog>`;
  return page({ lang, file: `projects/${p.slug}.html`, title: p.name, active: 'projects', cls: 'project', body, image: `projects/${p.slug}-01`, up: '../../' });
}

function about(lang) {
  const t = site[lang];
  const body = `<article class="prose with-logo"><img class="logo" src="../assets/logo.svg" width="420" height="420" alt="Spirit of Friendship, Tinh thần bằng hữu"><div><h1>${t.menu.about}</h1>
${t.about.map((p) => `<p>${links(p)}</p>`).join('\n')}
${t.aboutQuote.length ? `<blockquote>${t.aboutQuote.map((p) => `<p>${esc(p)}</p>`).join('')}<footer>${links(t.aboutSource)}</footer></blockquote>` : ''}
<section class="credits"><h2>${t.credits.title}</h2><dl>${t.credits.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></section>
<section class="credits"><h2>${t.thanks.title}</h2><div class="thanks">${t.thanks.groups.map(([k, names]) => `<div><h3>${esc(k)}</h3><ul>${names.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>`).join('')}</div></section>
</div></article>`;
  return page({ lang, file: 'about.html', title: t.menu.about, active: 'about', body });
}

function resource(lang) {
  const t = site[lang], L = t.labels;
  const body = `<article class="resource"><img class="knot" src="../assets/knot.svg?v=3" width="1128" height="226" alt="">
<h1 class="vh">${t.menu.resource}</h1>
<p>${esc(t.resourceIntro)}</p>
<div class="essays">
<section><h2>${L.timeline}</h2><p>${esc(t.timelineText)}</p><p><a href="timeline.html">${L.viewTimeline}</a></p></section>
${t.essays.map((e) => `<section><h2>${esc(e.title)}</h2><p class="by">${esc(e.author)}</p><p>${links(e.text)}</p><p>${e.url ? `<a href="${e.url}" rel="noopener">${L.readOnline}</a>` : `<a href="../assets/docs/${e.file}">${L.pdf}</a>`}</p></section>`).join('\n')}
</div></article>`;
  return page({ lang, file: 'resource.html', title: t.menu.resource, active: 'resource', body });
}

// Timeline sources: a citation in brackets, or a bare address, becomes a numbered note beside its entry
const CITATION = /https?:|[Tt]rang \d|\bp\. ?\d|\bpp\. ?\d|\bpg\. ?\d|ppg\.|[Ii]nterview|Phỏng vấn|Phòng vấn|cuộc trò chuyện|conversation between|‘Hai triển lãm|Nghị quyết số|Resolution|Decision Nr|Quyết định số|Radulovic, Veronika/;
const ADDRESS = /(?:https?:\/\/|www\.)[^\s;]+?(?=[).,;]*(?:\s|;|$))/g;
// Shows the article's title in place of its address; a title already in the text carries the link
function sourceLinks(text, lang) {
  const tags = [];
  const tag = (l, t) => `\u0001${tags.push(`<a href="${esc(l.href)}" rel="noopener">${esc(t)}</a>`) - 1}\u0002`;
  let out = text;
  for (const u of text.match(ADDRESS) || []) {
    const l = timelineLinks.find((x) => u.includes(x.match));
    if (!l) throw new Error(`No title for ${u} in timeline-links.json`);
    const t = l.title[lang] || l.title;
    const rest = out.replace(u, '');
    out = rest.includes(t) ? rest.replace(t, () => tag(l, t)) : out.replace(u, () => tag(l, t));
  }
  out = out.replace(/ +([;,.)])/g, '$1').replace(/\.;/g, ';').replace(/[:\s]+$/, '');
  return esc(out).replace(/\u0001(\d+)\u0002/g, (_, i) => tags[i]);
}
function splitNotes(item) {
  const notes = [];
  let text = '', depth = 0, start = 0;
  const mark = (note) => { notes.push(note.trim()); text = `${text.trimEnd()}\u0003`; };
  for (let i = 0; i < item.length; i++) {
    if (item[i] === '(' && !depth++) start = i;
    else if (item[i] === ')' && depth && !--depth) {
      const inner = item.slice(start + 1, i);
      if (CITATION.test(inner)) mark(inner); else text += `(${inner})`;
    } else if (!depth) text += item[i];
  }
  if (depth) throw new Error(`Unclosed bracket: ${item.slice(0, 80)}`);
  const bare = text.match(/\s(https?:\/\/\S+)\s*$/);
  if (bare) { text = text.slice(0, bare.index); mark(bare[1]); }
  return { text: text.replace(/\u0003\./g, '.\u0003'), notes };
}

function timelinePage(lang) {
  const t = site[lang], L = t.labels, years = timeline[lang];
  const founded = (y) => {
    const list = groups.filter((g) => g.year === y);
    return list.length ? `<div class="event"><div class="founded"><p>${L.founded}</p><ul>${list.map((g) => `<li><a href="groups/${g.slug}.html"><img src="../assets/images/${g.images[0].file}-t.webp" data-big="${big(g.images[0])}" width="320" height="320" alt="" loading="lazy"><span>${esc(g[lang].name)}</span></a></li>`).join('')}</ul></div></div>` : '';
  };
  let count = 0;
  const entries = (items) => {
    const list = [];
    for (const e of items.map(splitNotes)) {
      // An entry that is only a citation belongs to the entry before it
      if (!e.text.replace(/[\u0003.\s]/g, '') && list.length) { list.at(-1).text += '\u0003'; list.at(-1).notes.push(...e.notes); } else list.push(e);
    }
    return list.map(({ text, notes }) => {
      const first = count;
      const body = sourceLinks(text, lang).replace(/\u0003/g, () => `<sup><a href="#note${++count}" id="ref${count}">${count}</a></sup>`);
      return `<div class="event"><p>${body}</p>${notes.length ? `<ol class="notes" start="${first + 1}">${notes.map((n, i) => `<li id="note${first + i + 1}"><a class="num" href="#ref${first + i + 1}" aria-label="${L.backToText} ${first + i + 1}">${first + i + 1}</a><span>${sourceLinks(n, lang)}</span></li>`).join('')}</ol>` : ''}</div>`;
    }).join('');
  };
  const body = `<article class="timeline"><header><h1>${L.timeline}</h1><p>${esc(t.timelineText)} <a href="../assets/docs/${t.timelineFile}">${L.timelinePdf}</a></p></header>
<nav class="years" aria-label="${L.years}">${years.map((y) => `<a href="#y${y.year}">${y.year}</a>`).join('')}</nav>
<div class="events">${years.map((y) => `<section id="y${y.year}"><h2>${y.year}</h2><div>${entries(y.items)}${founded(y.year)}</div></section>`).join('\n')}</div></article>`;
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
<meta property="og:image" content="${site.baseUrl}/assets/images/landing-1200.webp">
<link rel="icon" href="assets/favicon.svg?v=2" type="image/svg+xml">
${styles('')}
</head>
<body class="landing">
<main>
<h1 class="vh">Tinh thần bằng hữu | Spirit of Friendship</h1>
<img src="assets/images/landing-2400.webp" srcset="assets/images/landing-1200.webp 1200w, assets/images/landing-2400.webp 2400w" sizes="(max-aspect-ratio: 1/1) 150vh, 100vw" width="2400" height="1600" fetchpriority="high" alt="Khai mạc triển lãm Tinh thần bằng hữu, 29/09/2017">
<nav><a href="vi/index.html" lang="vi">Tiếng Việt</a><a href="en/index.html" lang="en">English</a></nav>
</main>
${foot}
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
const paper = css.match(/--paper: (#\w+)/)[1];
fs.writeFileSync(path.join(out, 'assets/knot.svg'), fs.readFileSync(path.join(root, 'assets/knot.svg'), 'utf8').replaceAll('#ffffff', paper));
write('index.html', landing);
const urls = [''];
for (const lang of ['vi', 'en']) {
  write(`${lang}/index.html`, home(lang));
  write(`${lang}/about.html`, about(lang));
  write(`${lang}/projects.html`, projectList(lang));
  write(`${lang}/resource.html`, resource(lang));
  write(`${lang}/timeline.html`, timelinePage(lang));
  site[lang].projects.forEach((p, i) => write(`${lang}/projects/${p.slug}.html`, projectPage(p, i, lang)));
  // The talk-fest used to have its own page; old links go to its place on the 2017 page
  write(`${lang}/projects/talk-fest.html`, `<!DOCTYPE html>\n<html lang="${lang}">\n<meta charset="utf-8">\n<title>${site[lang].siteName}</title>\n<link rel="canonical" href="${site.baseUrl}/${lang}/projects/spirit-of-friendship.html">\n<meta http-equiv="refresh" content="0; url=spirit-of-friendship.html#talk-fest">\n<p><a href="spirit-of-friendship.html#talk-fest">${site[lang].projects[0].name}</a></p>\n</html>\n`);
  groups.forEach((g, i) => write(`${lang}/groups/${g.slug}.html`, group(g, i, lang)));
  urls.push(`${lang}/`, ...['about', 'projects', 'resource', 'timeline'].map((p) => `${lang}/${p}.html`), ...site[lang].projects.map((p) => `${lang}/projects/${p.slug}.html`), ...groups.map((g) => `${lang}/groups/${g.slug}.html`));
  const index = groups.map((g) => ({
    n: g[lang].name, u: `groups/${g.slug}.html`, i: `${g.year}, ${g.cities.map((c) => site[lang].cities[c]).join(' + ')}`,
    k: [g.vi.name, g.en.name, g.vi.title, ...g.vi.location, ...g.vi.members.map((m) => m.replaceAll('*', '')), ...g.vi.notes, ...g.en.members.map((m) => m.replaceAll('*', '')), ...g.en.notes, ...g[lang].quotes.map((q) => q.author), ...(g.cities.includes('hcmc') ? ['Thành phố Hồ Chí Minh, TP. HCM, TPHCM, HCMC, Ho Chi Minh City'] : [])].join(' '),
  }));
  write(`assets/search-${lang}.js`, `window.SOF_INDEX=${JSON.stringify(index)};\n`);
}
write('.nojekyll', '');
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${site.baseUrl}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Built ${urls.length} pages for ${pad(groups.length)} groups into docs/`);
