(() => {
  // Tabs on the home page
  const views = [...document.querySelectorAll('.view')];
  if (views.length) {
    // Projects used to be a tab here
    if (location.hash === '#projects') { location.replace('projects.html'); return; }
    const show = () => {
      const id = views.some((v) => '#' + v.id === location.hash) ? location.hash.slice(1) : 'time';
      views.forEach((v) => v.classList.toggle('on', v.id === id));
      document.querySelectorAll('.tabs a').forEach((a) => {
        if (a.hash === '#' + id) {
          a.setAttribute('aria-current', 'true');
          a.parentElement.scrollLeft = a.offsetLeft - 20;
        }
        else a.removeAttribute('aria-current');
      });
      document.querySelectorAll('.langs a').forEach((a) => { a.hash = id === 'time' ? '' : id; });
    };
    const note = document.querySelector('.criteria');
    document.addEventListener('click', (e) => { if (!note.contains(e.target)) note.open = false; });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && note.open) { note.open = false; note.firstElementChild.focus(); } });
    document.querySelector('.tabs').addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      history.replaceState(null, '', a.hash);
      show();
      if (matchMedia('(max-width: 899px)').matches) scrollTo(0, 0);
    });
    addEventListener('hashchange', show);
    show();
  }

  // Slides on a group page (wide screens; phones get one scrolling page)
  const panel = document.querySelector('.panel');
  if (panel) {
    const slides = [...panel.querySelectorAll('.slide')];
    const count = panel.querySelector('.count');
    let at = 0;
    const go = (n) => {
      if (n < 0) { location.href = panel.dataset.prev; return; }
      if (n >= slides.length) { location.href = panel.dataset.next; return; }
      at = n;
      slides.forEach((s, i) => s.classList.toggle('on', i === at));
      panel.classList.toggle('on-photo', at > 0);
      count.textContent = `${at + 1}/${slides.length}`;
    };
    // A red arrow under a long text until its last line shows
    const text = panel.querySelector('.text');
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'more';
    more.tabIndex = -1;
    more.setAttribute('aria-hidden', 'true');
    text.after(more);
    const cue = () => { more.hidden = text.scrollTop + text.clientHeight > text.scrollHeight - 6; };
    more.addEventListener('click', () => text.scrollBy({ top: text.clientHeight - 80, behavior: 'smooth' }));
    text.addEventListener('scroll', cue, { passive: true });
    new ResizeObserver(cue).observe(text);
    document.fonts.ready.then(cue);
    panel.querySelector('.prev').addEventListener('click', () => go(at - 1));
    panel.querySelector('.next').addEventListener('click', () => go(at + 1));
    addEventListener('keydown', (e) => {
      if (e.target.matches('input') || e.altKey || e.ctrlKey || e.metaKey || !matchMedia('(min-width: 900px)').matches) return;
      if (e.key === 'ArrowLeft') go(at - 1);
      if (e.key === 'ArrowRight') go(at + 1);
      if (e.key === 'Escape') location.href = panel.querySelector('.close').href;
    });
    go(0);
    // The other photos of the group load once the page is up, so the arrows show them at once
    const rest = () => slides.forEach((s) => { s.querySelector('img').loading = 'eager'; });
    if (matchMedia('(min-width: 900px)').matches) document.readyState === 'complete' ? rest() : addEventListener('load', rest);
  }

  // Pointing at a group starts loading its photo before the page opens
  const warmed = new Set();
  const warm = (e) => {
    const a = e.target.closest && e.target.closest('a[href*="groups/"]');
    const t = a && a.querySelector('img[data-big]');
    if (!t || warmed.has(t.dataset.big)) return;
    warmed.add(t.dataset.big);
    new Image().src = new URL(t.dataset.big, t.src).href;
  };
  addEventListener('pointerover', warm, { passive: true });
  addEventListener('touchstart', warm, { passive: true });

  // Videos load from YouTube only when someone presses play
  document.querySelectorAll('.play').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.video}?autoplay=1`;
    f.title = a.getAttribute('aria-label');
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    a.replaceWith(f);
    f.focus();
  }));

  // The text on a project page runs on from under the facts to under the picture: break it where the two columns end level
  const sheet = document.querySelector('.sheet');
  if (sheet) {
    const [a, b] = sheet.querySelectorAll('.story'), built = [a.innerHTML, b.innerHTML], whole = built.join('');
    const deep = (el) => el.parentElement.getBoundingClientRect().height;
    const spots = () => [...a.children].flatMap((p, n) => {
      const list = n ? [[a, n]] : [], walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) for (const m of walk.currentNode.data.matchAll(/ /g)) list.push([walk.currentNode, m.index]);
      return list;
    });
    const cut = (k) => {
      a.innerHTML = whole;
      const all = spots(), r = document.createRange();
      r.setStart(...all[k]);
      r.setEnd(a, a.childNodes.length);
      b.replaceChildren(r.extractContents());
      return deep(a) - deep(b);
    };
    const photo = sheet.querySelector('.lead:not(.poster) img');
    let last = 0;
    const level = () => {
      last = sheet.clientWidth;
      [photo, a, b].forEach((el) => { if (el) el.style.cssText = ''; });
      if (matchMedia('(max-width: 899px)').matches) { a.innerHTML = built[0]; b.innerHTML = built[1]; return; }
      a.innerHTML = whole;
      const end = spots().length - 1;
      let lo = 0, hi = end;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cut(mid) >= 0) hi = mid; else lo = mid + 1; }
      // Near that point, take the most level break that leaves no single line of a paragraph alone
      const line = parseFloat(getComputedStyle(a).lineHeight) || 26, short = (p) => p.getBoundingClientRect().height < line * 1.5;
      let best = lo, least = Infinity;
      for (let k = Math.max(0, lo - 30); k <= Math.min(end, lo + 30); k += 1) {
        const off = Math.abs(cut(k)), split = b.textContent.startsWith(' ');
        const score = off + (split && (short(a.lastElementChild) || short(b.firstElementChild)) ? 60 : 0) + (a.lastElementChild.matches('.sub') ? 200 : 0);
        if (score <= least) { least = score; best = k; }
      }
      const rest = cut(best);
      // The few pixels left go to the photo, or above the text of the shorter column
      if (photo && rest > -50 && rest < 50) photo.style.cssText = `height: ${photo.getBoundingClientRect().height + rest}px; object-fit: cover`;
      else if (Math.abs(rest) < 50) { const el = rest > 0 ? b : a; el.style.marginTop = `${parseFloat(getComputedStyle(el).marginTop) + Math.abs(rest)}px`; }
    };
    new ResizeObserver(() => { if (sheet.clientWidth !== last) level(); }).observe(sheet);
    level();
    document.fonts.ready.then(level);
  }

  // Program photos slide a row at a time, and go round at the ends
  const near = new IntersectionObserver((seen) => seen.forEach((s) => {
    if (!s.isIntersecting) return;
    near.unobserve(s.target);
    s.target.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
  }), { rootMargin: '800px' });
  document.querySelectorAll('.reel').forEach((reel) => {
    near.observe(reel);
    const strip = reel.querySelector('.shots');
    const slide = (way) => {
      const end = strip.scrollWidth - strip.clientWidth, x = strip.scrollLeft;
      const to = way > 0 ? (x > end - 5 ? 0 : x + strip.clientWidth + 8) : (x < 5 ? end : x - strip.clientWidth - 8);
      strip.scrollTo({ left: to, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    reel.querySelector('.prev').addEventListener('click', () => slide(-1));
    reel.querySelector('.next').addEventListener('click', () => slide(1));
  });

  // Project photos open large, one gallery at a time
  const viewer = document.querySelector('.viewer');
  if (viewer) {
    const img = viewer.querySelector('img');
    let set = [], at = 0;
    const go = (n) => {
      at = (n + set.length) % set.length;
      img.src = set[at].href;
      [at + 1, at - 1].forEach((k) => { new Image().src = set[(k + set.length) % set.length].href; });
      img.alt = set[at].querySelector('img').alt;
      viewer.querySelector('.count').textContent = `${at + 1}/${set.length}`;
    };
    document.querySelectorAll('.shots a, a.lead').forEach((a) => a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      set = [...(a.closest('.shots') || document.querySelector('.install .shots')).querySelectorAll('a')];
      if (a.matches('.poster')) set.unshift(a);
      go(Math.max(0, set.findIndex((x) => x.href === a.href)));
      viewer.showModal();
    }));
    viewer.querySelector('.prev').addEventListener('click', () => go(at - 1));
    viewer.querySelector('.next').addEventListener('click', () => go(at + 1));
    viewer.querySelector('.shut').addEventListener('click', () => viewer.close());
    viewer.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') go(at - 1);
      if (e.key === 'ArrowRight') go(at + 1);
    });
  }

  // Search, ignoring Vietnamese accents
  const q = document.getElementById('q');
  const box = document.getElementById('results');
  if (q && window.SOF_INDEX) {
    const plain = (s) => s.toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const tidy = (s) => ' ' + plain(s).replace(/[^a-z0-9]+/g, ' ');
    const index = window.SOF_INDEX.map((g) => ({ ...g, name: tidy(g.n), all: tidy(`${g.n} ${g.i} ${g.k}`) }));
    const run = () => {
      const phrase = ' ' + tidy(q.value).trim();
      const words = phrase.split(/\s+/).filter(Boolean);
      box.replaceChildren();
      box.hidden = !words.length;
      if (!words.length) return;
      const hits = index.filter((g) => words.every((w) => g.all.includes(' ' + w)))
        .map((g) => ({ ...g, rank: g.name.includes(phrase) * 2 + g.all.includes(phrase) }))
        .sort((a, b) => b.rank - a.rank);
      for (const g of hits) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        const small = document.createElement('small');
        a.href = q.dataset.root + g.u;
        a.textContent = g.n;
        small.textContent = g.i;
        a.append(small);
        li.append(a);
        box.append(li);
      }
      if (!hits.length) {
        const li = document.createElement('li');
        li.className = 'none';
        li.textContent = q.dataset.empty;
        box.append(li);
      }
    };
    q.addEventListener('input', run);
    q.addEventListener('focus', run);
    q.parentElement.addEventListener('keydown', (e) => {
      const items = [q, ...box.querySelectorAll('a')];
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        items[Math.min(items.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
      }
      if (e.key === 'Enter' && i === 0 && items[1]) items[1].click();
      if (e.key === 'Escape') { e.stopPropagation(); box.hidden = true; q.focus(); }
    });
    document.addEventListener('click', (e) => { if (!q.parentElement.contains(e.target)) box.hidden = true; });
  }
})();
