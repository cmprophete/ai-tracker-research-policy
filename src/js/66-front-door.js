  /* ── THE FRONT DOOR: what the About view's tiles say and show ─────────────────────────────────────────────────────
     The About view (src/views/50-about.html, styled by src/styles/frontdoor.css) is the page the site opens on: the three parts of the dashboard as three bands, each with the team's own words, a tile for each tab and the part's
     "How this section is built." note. The team's words are markup and are never touched here. This file draws what the tiles show of the data: a line of numbers, a small chart, the newest papers, the pathways of the
     Brief, a small map. The owner chose the arrangement from ten mockups on 2026-12-14 (docs/front-door.md).

     THE RULE IS THE ONE EVERY MASTHEAD FOLLOWS: nothing a tile says is typed. Every number, name and date is worked out from the data files when the view is drawn, with the rule the tab itself uses, so a tile and its tab cannot
     disagree (the helpers are the tabs' own: legGet.listed for the bills, legSteps for the map's shades, policyMapCounts for the Landscape, agCounts for the Brief, enfRowsOf for the lists, the Fact Bank's own liveFacts rule below),
     and the tests hold each tile to its tab. A piece whose data is missing is left out, with the caption that labels it (hidden), and never shown with a stand-in figure. Text that comes from the data goes in as textContent.

     DRAWN ONCE, ON FIRST SHOW (setView calls buildFrontDoor, as it calls buildAgenda), because the page opens on About: the tiles that need only the data already in the page are drawn at once, before the first paint.
     TWO FILES ARE NOT IN THE PAGE, the Fact Bank's (569 KB) and the bills' (472 KB), which 05-lazy.js fetches on first use so that no other tab waits for them. The Fact Bank tile (a count of facts and the commonest topics) and the
     Government action tile (the bills line and the map) need them, so the front door asks for both once the view is drawn and the browser is idle (requestIdleCallback; a browser without it waits 200 ms), through the same
     loadPayload and legWhenBills the tabs use, so a file is fetched once whoever asks first. Each piece appears when its file arrives, and stays out if it never does: until then the tile is its title, its question and its link.
     This is a cost the owner agreed to for live numbers on the first page, and it is the one place the page fetches data nobody asked for; if it has to go, the alternative is a small generated file of just these numbers (a new
     tool and a step in the daily sync), which would also be stale between syncs. The tests' pages (tests/dom.js) have no idle time, so they queue the call and a test that wants it runs it (runIdle). */
  const FD_NS = 'http://www.w3.org/2000/svg';
  const FD_NB = '\u00a0';   // a date never breaks across two lines: its spaces are non-breaking, so a narrow tile wraps before the month and not inside "August 14, 2026"
  const fdDrawn = {};   // the groups of pieces that have drawn (see FD_GROUPS): a group that drew at once is not drawn again when its file arrives
  let fdBuilt = false;

  /* Reading data that may not be there: a data file that did not load leaves its global undefined, and the bare name throws a ReferenceError, which becomes null (the piece is left out). */
  function fdSafe(fn) { try { const v = fn(); return v === undefined ? null : v; } catch (e) { return null; } }
  const fdNum = n => Number(n).toLocaleString('en-US');
  const fdCount = (n, one, many) => fdNum(n) + ' ' + (n === 1 ? one : (many || one + 's'));
  const fdDate = iso => legDateLong(iso).replace(/ /g, FD_NB);   // legDateLong, the Government action tab's own format: "November 23, 2026"
  const fdSince = (lead, iso) => (iso && fdDate(iso)) ? lead + fdDate(iso) : '';
  const fdLatest = list => list.filter(s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))).sort().slice(-1)[0] || '';
  function fdEl(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fdSvg(name, attrs) { const e = document.createElementNS(FD_NS, name); Object.keys(attrs || {}).forEach(k => e.setAttribute(k, attrs[k])); return e; }

  /* ── what the data says ──────────────────────────────────────────────────────────────────────────────────────────── */
  /* The facts the Fact Bank lists: a fact is listed only while its paper is (liveFacts in 80-fact-bank.js), and the topics are counted over those, most common first, as the tab's chips are. */
  function fdFacts() {
    const paperMap = Object.fromEntries(RESEARCH_DATA.map(p => [p.id, p]));
    const live = FACT_BANK.filter(f => paperMap[f.paperId]);
    if (!live.length) return null;
    const kw = {};
    live.forEach(f => (f.keywords || []).forEach(k => { kw[k] = (kw[k] || 0) + 1; }));
    return { n: live.length, sources: new Set(live.map(f => f.paperId)).size, topics: Object.keys(kw).sort((a, b) => kw[b] - kw[a]).map(k => ({ label: KW_LABELS[k] || k, n: kw[k] })) };
  }
  /* The papers, split as the Papers tab's Geography filter splits them (a paper with no geography is a US one there), and the newest ADDED, which is when the team put a paper in, not when it was published (the Papers
     list's "Newest first" goes by publication date). Papers added on the same day come with the highest id first. */
  function fdPapers() {
    if (!RESEARCH_DATA.length) return null;
    const when = r => r.added || r.date || '';
    const newest = RESEARCH_DATA.slice().sort((a, b) => (when(a) < when(b) ? 1 : when(a) > when(b) ? -1 : 0) || (b.id - a.id));
    return { n: RESEARCH_DATA.length, us: RESEARCH_DATA.filter(r => (r.geography || 'us') === 'us').length, intl: RESEARCH_DATA.filter(r => r.geography === 'intl').length, newest };
  }
  function fdBrief() {
    const a = agData();
    if (!a) return null;
    const c = agCounts(a);
    return { author: a.author, when: agWhen(a), pathways: a.pathways.map(p => ({ id: p.id, label: p.label })), ideas: c.ideas };
  }
  /* The Landscape's areas, by name, with how many policies each holds: policyMapCounts' rule (an archived policy is already out of POLICY_DATA, 00-state.js), and a row with none is not drawn. */
  function fdAreas() {
    const c = policyMapCounts();
    if (!c.policies) return null;
    const by = {};
    POLICY_DATA.forEach(p => { const row = CATEGORY_MERGE_MAP[p.category]; if (row in MERGED_POLICY_CATEGORIES) by[row] = (by[row] || 0) + 1; });
    return { policies: c.policies, areas: c.areas, rows: policyAreasInOrder().filter(([id]) => by[id]).map(([id, label]) => ({ label, n: by[id] })) };
  }
  /* The bills the Legislation section lists with nothing chosen (legGet.listed), by state on the map, and the newest day either feed was read (the tab's own "Last updated" is the newest of its sources' dates). */
  function fdBills() {
    const list = legGet.listed();
    if (!list.length) return null;
    const by = {};
    list.forEach(b => { if (legLevel(b) === 'state' && legOnMap(b.state)) by[b.state] = (by[b.state] || 0) + 1; });
    const feeds = legGet.feeds() || {};
    return { n: list.length, by, read: fdLatest(Object.keys(feeds).map(k => feeds[k] && feeds[k].read)) };
  }
  function fdOrders() {
    const rows = enfRowsOf(ENF_LISTS.find(k => k.kind === 'order'));
    return rows.length ? { n: rows.length, through: fdSafe(() => EXECUTIVE_ORDERS_READ.latest.published) } : null;   // through: the newest order the Federal Register reader saw
  }
  function fdCases() {
    const rows = enfRowsOf(ENF_LISTS.find(k => k.kind === 'enforcement'));
    return rows.length ? { n: rows.length, checked: fdLatest(rows.map(a => a.asOf)) } : null;   // the enforcement actions and the key cases, the one list
  }

  /* ── the pieces ──────────────────────────────────────────────────────────────────────────────────────────────────── */
  /* A line is plain text beside a tile's title or a section's pill: [data-line="key"] in the markup. A picture is a chart, a list or the map in a host element, [data-fd="key"]. `group` says when it can be drawn:
     'static' for the data the page already holds, 'facts' and 'bills' for the two files fetched after it. `data` reads what it draws from, once for all the pieces of a pass. */
  const FD_LINES = {
    factBank:    { group: 'facts',  data: fdFacts,  text: f => `${fdCount(f.n, 'fact')} from ${fdCount(f.sources, 'paper')}` },
    papersCount: { group: 'static', data: fdPapers, text: p => fdCount(p.n, 'paper') },
    brief:       { group: 'static', data: fdBrief,  text: b => `Ideas for shared economic prosperity: ${fdCount(b.pathways.length, 'pathway')}, ${fdCount(b.ideas, 'idea')}` },
    landscape:   { group: 'static', data: fdAreas,  text: a => `${fdCount(a.policies, 'policy', 'policies')} in ${fdCount(a.areas, 'area')}` },
    legislation: { group: 'bills',  data: fdBills,  text: b => fdCount(b.n, 'bill') + fdSince(', read ', b.read) },
    orders:      { group: 'static', data: fdOrders, text: o => fdCount(o.n, 'executive order') + fdSince(', read through ', o.through) },
    cases:       { group: 'static', data: fdCases,  text: c => fdCount(c.n, 'entry', 'entries') + fdSince(', checked ', c.checked) },
  };
  const FD_VISUALS = {
    topics:   { group: 'facts',  data: fdFacts,  draw: (host, f) => fdBars(host, f.topics.slice(0, +host.getAttribute('data-n') || 6)) },
    split:    { group: 'static', data: fdPapers, draw: (host, p) => fdSplit(host, p) },
    newest:   { group: 'static', data: fdPapers, draw: (host, p) => fdNewest(host, p.newest.slice(0, +host.getAttribute('data-n') || 2)) },
    areas:    { group: 'static', data: fdAreas,  draw: (host, a) => fdBars(host, a.rows) },
    map:      { group: 'bills',  data: fdBills,  draw: (host, b) => fdMap(host, b.by) },
  };
  const FD_GROUPS = ['static', 'facts', 'bills'];

  /* A small bar chart: a label, the count at the end of its line, and under them a bar the count's share of the largest (a picture of the number beside it, so aria-hidden). It grows when its list takes .is-in (fdGrow). */
  function fdBars(host, rows) {
    host.textContent = '';
    if (!rows || !rows.length) return false;
    const top = rows.reduce((m, r) => Math.max(m, r.n), 0) || 1;
    rows.forEach(r => {
      const li = fdEl('li'), track = fdEl('span', 'fd-bar-track'), fill = fdEl('span', 'fd-bar-fill');
      li.appendChild(fdEl('span', 'fd-bar-label', r.label));
      li.appendChild(document.createTextNode(' '));   // a real space between the name and its count, so any reader of the text hears "Corporate power 109"; the grid ignores it
      li.appendChild(fdEl('span', 'fd-bar-n', fdNum(r.n)));
      track.setAttribute('aria-hidden', 'true');
      fill.style.setProperty('--w', Math.max(3, Math.round(100 * r.n / top)) + '%');
      track.appendChild(fill);
      li.appendChild(track);
      host.appendChild(li);
    });
    return true;
  }
  function fdLegendItem(cls, text) {
    const item = fdEl('span', 'fd-legend-item'), dot = fdEl('span', 'fd-legend-dot ' + cls);
    dot.setAttribute('aria-hidden', 'true');
    item.appendChild(dot);
    item.appendChild(document.createTextNode(text));
    return item;
  }
  /* The papers, US against international, as one bar with a legend: the colours are the Geography filter's (--g-us, --g-intl). */
  function fdSplit(host, p) {
    host.textContent = '';
    const bar = fdEl('div', 'fd-split'), us = fdEl('span', 'fd-split-us'), intl = fdEl('span', 'fd-split-intl'), legend = fdEl('p', 'fd-legend');
    bar.setAttribute('aria-hidden', 'true');
    us.style.flexGrow = p.us; intl.style.flexGrow = p.intl;
    bar.appendChild(us); bar.appendChild(intl);
    legend.appendChild(fdLegendItem('fd-split-us', fdNum(p.us) + ' US'));
    legend.appendChild(document.createTextNode(' '));
    legend.appendChild(fdLegendItem('fd-split-intl', fdNum(p.intl) + ' international'));
    host.appendChild(bar); host.appendChild(legend);
    return true;
  }
  /* The newest papers. An entry is ONE link, the title and the line about where it is from, so the link's own box is the target; it opens that paper in the Papers tab (#entry/<id>). */
  function fdNewest(host, papers) {
    host.textContent = '';
    if (!papers.length) return false;
    papers.forEach(r => {
      const a = fdEl('a', 'fd-entry'), li = fdEl('li');
      a.href = '#entry/' + r.id;
      a.appendChild(fdEl('span', 'fd-hit', r.title));
      a.appendChild(document.createTextNode(' '));
      a.appendChild(fdEl('span', 'fd-hit-meta', r.source + (r.added && legDateLong(r.added) ? ', added ' + fdDate(r.added) : '')));
      li.appendChild(a);
      host.appendChild(li);
    });
    return true;
  }
  /* The Government action tab's map, drawn small and shaded the way the tab shades it: the thirds of the states that have bills (legSteps), by the bills it lists with nothing chosen. A line under it names the three
     states with the most, and pointing at a state names it and its count there. The state under the pointer is outlined by a path drawn on top of them all, as the tab does with its ring, never by moving the state
     itself in the document: a node moved between the pointer going over it and the button going down loses the click. */
  function fdMap(host, by) {
    host.textContent = '';
    const map = legGet.map(), steps = legSteps(by);
    const top = Object.keys(by).sort((a, b) => (by[b] - by[a]) || (a < b ? -1 : 1)).slice(0, 3);
    if (!map || !top.length) return false;   // no bills on any state: a bare map and "Most: ." would be worse than none
    const svg = fdSvg('svg', { 'class': 'fd-map', viewBox: `0 0 ${map.width} ${map.height}`, 'aria-hidden': 'true', focusable: 'false' }), cap = fdEl('p', 'fd-cap fd-map-cap');
    Object.entries(map.states).sort((a, b) => a[1].name.localeCompare(b[1].name)).forEach(([code, s]) => {
      const n = steps.of(by[code] || 0);
      svg.appendChild(fdSvg('path', { 'class': 'fd-state' + (n ? ' b' + n : ''), 'data-code': code, d: s.d }));
    });
    const base = 'Darker states have more bills. Most: ' + top.map(c => `${map.states[c].name} ${by[c]}`).join(', ') + '.';
    cap.textContent = base;
    const halo = fdSvg('path', { 'class': 'fd-ring-halo', d: '' }), ring = fdSvg('path', { 'class': 'fd-ring', d: '' });
    svg.appendChild(halo);
    svg.appendChild(ring);
    svg.addEventListener('mouseover', e => {
      const code = e.target.getAttribute && e.target.getAttribute('data-code');
      if (!code || !map.states[code]) return;
      halo.setAttribute('d', map.states[code].d);
      ring.setAttribute('d', map.states[code].d);
      const n = by[code] || 0;
      cap.textContent = `${map.states[code].name}: ${n ? fdCount(n, 'bill') : 'no bills'}`;
    });
    svg.addEventListener('mouseleave', () => { halo.setAttribute('d', ''); ring.setAttribute('d', ''); cap.textContent = base; });
    host.appendChild(svg);
    host.appendChild(cap);
    return true;
  }

  /* Show or hide a host, and the caption that labels it (the host's wrapper, when it has one): hidden, so a label is never left over an empty space. A wide tile whose map is out takes the whole row for its sections. */
  function fdShow(host, on) {
    host.hidden = !on;
    const wrap = host.parentElement;
    if (wrap && wrap.parentElement && wrap.parentElement.classList.contains('fd-tile-body') && Array.from(wrap.children).some(c => c.classList.contains('fd-cap--above'))) wrap.hidden = !on;
    if (host.getAttribute('data-fd') === 'map') { const tile = host.closest('.fd-tile'); if (tile) tile.classList.toggle('fd-no-map', !on); }
  }
  /* Bars grow from nothing when their list takes .is-in; two frames let the browser draw them at nothing first. */
  function fdGrow(node) {
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : fn => setTimeout(fn, 16);
    raf(() => raf(() => node.classList.add('is-in')));
  }

  /* Draw the pieces of one group (every group, with none given) from the data as it stands. */
  function fdDraw(area, group) {
    const read = new Map(), dataOf = fn => { if (!read.has(fn)) read.set(fn, fdSafe(fn)); return read.get(fn); };
    const groups = group ? [group] : FD_GROUPS;
    groups.forEach(g => {
      area.querySelectorAll('[data-line]').forEach(el => {
        const spec = FD_LINES[el.getAttribute('data-line')], d = spec && spec.group === g ? dataOf(spec.data) : null;
        if (!spec || spec.group !== g) return;
        const text = d ? fdSafe(() => spec.text(d)) : null;
        el.textContent = text || '';
        el.hidden = !text;
        if (text) fdDrawn[g] = true;
      });
      area.querySelectorAll('[data-fd]').forEach(host => {
        const spec = FD_VISUALS[host.getAttribute('data-fd')], d = spec && spec.group === g ? dataOf(spec.data) : null;
        if (!spec || spec.group !== g) return;
        const ok = !!(d && fdSafe(() => spec.draw(host, d)));
        if (!ok) host.textContent = '';
        fdShow(host, ok);
        if (ok) { fdDrawn[g] = true; if (host.classList.contains('fd-bars')) fdGrow(host); }
      });
    });
  }

  /* "Read more": on a phone the paragraphs under a part's question fold, and this opens and closes them (the fold itself is CSS, in frontdoor.css, and applies once #aboutArea has fd-js). */
  function fdFold(area) {
    area.querySelectorAll('.fd-more').forEach(more => {
      const btn = more.querySelector('.fd-more-btn');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const open = !more.classList.contains('is-open');
        more.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }
  /* The map sits above its tile's link (so it can answer the pointer), and a click on it follows that link. Wired once, here, not where the map is drawn. */
  function fdWireMap(area) {
    area.querySelectorAll('[data-fd="map"]').forEach(host => {
      const go = host.closest('.fd-tile') && host.closest('.fd-tile').querySelector('.fd-tile-link');
      if (go) host.addEventListener('click', () => go.click());
    });
  }
  /* A tile's link, a section link and the map all open a tab from low down the About page. The page kept its scroll position, so the viewer landed part-way down the tab, under a different heading than the one the
     link named (the owner, 2026-12-16: "some of the links direct the viewer to different areas and headers"). Each now opens its tab at the top. A paper in "Newest added" is left alone: it opens its own row. */
  function fdTopOnOpen(area) {
    area.addEventListener('click', e => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a.fd-tile-link, a.about-link[href^="#"]');
      if (a) requestAnimationFrame(() => window.scrollTo(0, 0));
    });
    area.querySelectorAll('[data-fd="map"]').forEach(host => host.addEventListener('click', () => requestAnimationFrame(() => window.scrollTo(0, 0))));
  }
  const fdIdle = fn => (typeof window.requestIdleCallback === 'function') ? window.requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200);

  function buildFrontDoor() {
    const area = document.getElementById('aboutArea');
    if (fdBuilt || !area) return;
    fdBuilt = true;
    area.classList.add('fd-js');
    fdFold(area);
    fdWireMap(area);
    fdTopOnOpen(area);
    fdDraw(area);
    // The Fact Bank's and the bills' files, once the view is drawn and the browser has a moment: what a file adds is drawn when it arrives, unless it was in the page already and drew at once.
    fdIdle(() => {
      if (typeof loadPayload === 'function') loadPayload('data/fact-bank-data.js').then(() => { if (!fdDrawn.facts) fdDraw(area, 'facts'); }, () => {});
      if (typeof legWhenBills === 'function') legWhenBills(() => { if (!fdDrawn.bills) fdDraw(area, 'bills'); });
    });
  }
