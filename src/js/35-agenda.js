  /* ── AGENDA: Becky Chao's brief ───────────────────────────────────────────────────────────────────────────────────
     The Brief tab (its view key and every internal name still say agenda; it was called Agenda until 2026-11-19) is an excerpt of "Ideas for Shared Economic Prosperity in the AI Transition" (Becky Chao, April 2026), drawn from
     data/agenda-data.js. That file's header says what in it is the brief's (the text and the sources, character for character,
     less the cut it names) and what is ours (the short pathway names, the opening line of an idea, the pointers). This script changes no word of it: text goes through escapeHTML and the three marks of the data's tiny markup
     (**bold**, *italic*, [^n] for footnote mark n) and nothing else, and the tests compare what the page shows with the data.

     What the page is (the owner's mockup, 2026-12-15, read in from prototypes/brief-redesign.html), and why:
       - Each pathway is a shaded band (the About page's .fd-band look) with a mark of its own beside its title, and each idea in it is a
         tile (the About page's .fd-tile look), stacked. A tile shows the idea's title and the first paragraph of the brief's text for it,
         whole, with its opening sentence (the data's `lede`) set a little heavier. The rest of an idea's text is not on the page: the owner chose
         that on 2026-12-15 ("just use the argument"), to be shown to the brief's author first. There are no accordions for ideas any more, and no
         overview row, no open-all link and no "On the Landscape" pointers; the pill under each idea, "Explore the Policy Landscape", is a plain
         link to the Landscape (#policy), so that the policies are the Landscape's to show and are not set beside the brief's words as ours.
       - Be sent to a part of it: every section has an address (#brief/<id>: a pathway, an idea or sources), so one can be linked to or opened
         in a new tab; the router scrolls there, and focuses and marks an idea. A plain click on an in-page link (a source drawer's "All sources")
         scrolls and rewrites the address bar in place (replaceState), as the rest of the app does, instead of piling up history.
       - See a source without leaving the sentence: a footnote number is a button that opens that note in a drawer right under
         its paragraph (not a floating tooltip, which cannot be reached by keyboard or tapped reliably on a phone). One drawer is
         open at a time; Escape closes it. The Sources list at the end (the one accordion left) holds all of them, each with a link back to its passage;
         a note that cites a passage that is not shown has no link back (its number is not in the page).

     Drawn once, on first open (setView calls buildAgenda); every name here starts ag or agenda because the whole app shares one
     scope. The router's #brief/<id> route calls agendaGo; the masthead's standfirst is agendaMasthead (TAB_DESCS.agenda). */
  let agBuilt = false;
  let agFlashTimer = 0;

  function agData() {
    return (typeof AGENDA_DATA !== 'undefined' && AGENDA_DATA && Array.isArray(AGENDA_DATA.pathways) && AGENDA_DATA.notes) ? AGENDA_DATA : null;
  }
  function agCounts(a) {
    return { pathways: a.pathways.length, ideas: a.pathways.reduce((n, p) => n + p.ideas.length, 0), sources: Object.keys(a.notes).length };
  }
  // The masthead's standfirst, under the question (TAB_DESCS.agenda.lede in 70-render.js). It is the owner's own sentence (2026-11-19: "Pulled from Becky Chao's April 2026 brief, <title> (link: <url>), below are four
  // pathways, from modernizing the social contract to mitigating AI's role in exacerbating the affordability crisis. Open an idea to read it, and any footnote number to see its source."): the brief's title is the link to
  // the whole paper (the data's `url`; without one it is plain text). The count of pathways is computed from the data, never typed (the rule every masthead here follows). There is no count of ideas or sources: the owner has
  // kept counts out of mastheads before (the Landscape's, 2026-11-18), and the page shows them where they are used (the Sources row). The two ends of the range are the brief's own words for its first and last pathway.
  // It comes in two forms that say the same thing: the text, and the html that holds the link (applyMastheadCopy writes the html).
  const agWhen = a => a.date ? a.date.charAt(0) + a.date.slice(1).toLowerCase() : '';   // "APRIL 2026" in the data, "April 2026" in a sentence
  function agendaMasthead() {
    const a = agData();
    if (!a) return 'Coming soon.';
    return `${a.title} details ${spellNumber(a.pathways.length)} pathways, from modernizing the social contract to mitigating AI\u2019s role in exacerbating the affordability crisis.`;
  }
  function agendaMastheadHTML() {
    const a = agData();
    if (!a) return 'Coming soon.';
    const title = a.url ? `<a href="${escapeHTML(a.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(a.title)}</a>` : escapeHTML(a.title);
    return `${title} details ${spellNumber(a.pathways.length)} pathways, from modernizing the social contract to mitigating AI&rsquo;s role in exacerbating the affordability crisis.`;
  }

  // ── the data's markup → HTML ───────────────────────────────────────────────
  // Escape first, then turn the marks into tags: the text holds "&" and quotes but never an asterisk or a "[^" of its own (the data file's tests check that).
  function agInline(text) {
    return escapeHTML(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/\[\^(\d+)\]/g, (m, n) => `<button type="button" class="ag-ref" data-note="${n}" aria-expanded="false" aria-label="Source ${n}">${n}</button>`);
  }
  // A note: plain text with *italics*, and every URL in it a link, as in the PDF. A URL ends before the full stop, comma or semicolon that follows it.
  function agNote(text) {
    return escapeHTML(text)
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/https?:\/\/[^\s<]+/g, u => {
        const m = /^(.*?)([.,;]*)$/.exec(u);
        return `<a href="${m[1]}" target="_blank" rel="noopener noreferrer">${m[1]}</a>${m[2]}`;
      });
  }
  // Each pathway wears the colour of the Landscape area it is: the Landscape's four rows are these four pathways, in this order (see the note on .pol-cat-rows).
  const agColor = areaId => (typeof CAT_COLOR_VARS !== 'undefined' && CAT_COLOR_VARS[areaId]) || 'var(--muted)';

  // One mark per pathway (ours, not the brief's; the owner's mockup, 2026-12-15): a navy line on a 64 grid with a light tint, in the order of the pathways' ids. Decorative, so hidden from screen readers.
  const agSvg = inner => `<svg viewBox="0 0 64 64" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true">${inner}</svg>`;
  const AG_GLYPH = {
    'social-contract': agSvg('<path class="ag-gf" d="M8 33a24 22 0 0 1 48 0q-4-5-8-0.500-4-5-8 0-4-5-8 0-4-5-8 0-4-5-8 0.500z"/><path d="M32 12V8M32 33v17a5 5 0 0 1-10 0"/>'),
    workers: agSvg('<circle class="ag-gf" cx="23" cy="22" r="7"/><path d="M9 52c0-9 6-15 14-15s14 6 14 15"/><circle class="ag-gf" cx="43" cy="25" r="6"/><path d="M38 38c1.6-.7 3.3-1 5-1 8 0 13 5.5 13 14.500"/>'),
    markets: agSvg('<path d="M32 10v40M20 54h24M12 20h40"/><path d="M12 20L5 36M12 20l7 16M52 20l-7 16M52 20l7 16"/><path class="ag-gf" d="M5 36a7 7 0 0 0 14 0zM45 36a7 7 0 0 0 14 0z"/>'),
    affordability: agSvg('<path class="ag-gf" d="M15 27L32 14l17 13v27H15z"/><path d="M9 30L32 11l23 19"/><path d="M27 54V40h10v14"/>')
  };
  // An idea shows its first block, which is a paragraph in all eight. When it opens with the idea's `lede` (it does: the lede is its first sentence, character for character, the data's tests check that), that sentence is wrapped
  // so that it can be set heavier; the words and their order are the brief's, split in two spans and nothing else. The rest of the idea's blocks (more paragraphs, the first idea's four emerging ideas) are not drawn: see the header.
  function agFirstHTML(idea) {
    const b = idea.blocks[0];
    if (!b || !b.p) return '';
    if (idea.lede && b.p.startsWith(idea.lede)) return `<p class="ag-p"><span class="ag-leadin">${agInline(idea.lede)}</span>${agInline(b.p.slice(idea.lede.length))}</p>`;
    return `<p class="ag-p">${agInline(b.p)}</p>`;
  }
  // The idea is a tile (tabindex -1 so that a link to it can put focus there). Its pill goes to the Landscape and says which idea it was pressed under, in its name, so that eight identical links are told apart.
  function agIdeaHTML(idea) {
    const id = escapeHTML(idea.id);
    return `<article class="ag-tile" id="ag-${id}" data-ag="${id}" data-ag-kind="idea" tabindex="-1" aria-labelledby="ag-${id}-h">`
      + `<h3 class="ag-tile-title" id="ag-${id}-h">${escapeHTML(idea.title)}</h3>${agFirstHTML(idea)}`
      + `<a class="ag-explore" href="#policy" aria-label="Explore the Policy Landscape: ${escapeHTML(idea.title)}">Explore the Policy Landscape <span aria-hidden="true">&rarr;</span></a></article>`;
  }
  function agPathwayHTML(p) {
    const id = escapeHTML(p.id);
    return `<section class="ag-section ag-pathway" id="ag-${id}" data-ag="${id}" style="--cat-color:${agColor(p.area)}" aria-labelledby="ag-${id}-h">`
      + `<div class="ag-pw-head"><span class="ag-glyph" aria-hidden="true">${AG_GLYPH[p.id] || ''}</span><h2 class="ag-h" id="ag-${id}-h"><span>${escapeHTML(p.title)}</span></h2></div>`
      + `<div class="ag-ideas">${p.ideas.map(agIdeaHTML).join('')}</div></section>`;
  }
  // The Sources list is one more accordion row, so the end of a long page does not open on 57 paragraphs of citations.
  function agSourcesHTML(a) {
    const nums = Object.keys(a.notes).map(Number).sort((x, y) => x - y);
    // A note's "See in the text" is drawn only if the passage that cites it is on the page (a tile shows its first paragraph only).
    const shown = new Set(); a.pathways.forEach(p => p.ideas.forEach(i => { const b = i.blocks[0]; if (b && b.p) (b.p.match(/\[\^(\d+)\]/g) || []).forEach(m => shown.add(+m.slice(2, -1))); }));
    const items = nums.map(n => `<li class="ag-note" id="ag-note-${n}"><span class="ag-note-n" aria-hidden="true">${n}</span><div class="ag-note-main">`
      + `<div class="ag-note-text">${agNote(a.notes[n])}</div>${shown.has(n) ? `<button type="button" class="ag-back" data-note="${n}" aria-label="See source ${n} in the text">See in the text</button>` : ''}</div></li>`).join('');
    return '<section class="ag-section" id="ag-sources" data-ag="sources" aria-labelledby="ag-sources-h"><h2 class="ag-h" id="ag-sources-h">Sources</h2>'
      + '<article class="ag-idea ag-sources-card" id="ag-sources-card" data-ag-kind="sources">'
      + '<h3 class="ag-idea-h"><button type="button" class="ag-idea-btn" aria-expanded="false" aria-controls="ag-sources-body">'
      + `<span class="ag-idea-text"><span class="ag-idea-title">All ${nums.length} sources</span><span class="ag-idea-lede">Every footnote in the brief, in order. Each one links back to the passage that cites it.</span></span>`
      + '<span class="ui-chevron ag-chev" aria-hidden="true"></span></button></h3>'
      + `<div class="ag-idea-body" id="ag-sources-body" hidden><ol class="ag-notes" role="list">${items}</ol></div></article></section>`;
  }
  // The sticky pathway switcher: one pill per pathway (its icon and short label), each a link to #brief/<id> that agClick sends through agendaGo. It stays under the top bar while the page scrolls,
  // and agSpy marks the pathway being read with aria-current, so the reader always knows where they are and can jump without scrolling back.
  function agSwitchHTML(a) {
    return '<nav class="ag-switch" id="agSwitch" aria-label="Pathways">' + a.pathways.map(p => {
      const id = escapeHTML(p.id);
      return `<a class="ag-switch-pill ag-go" href="#brief/${id}" data-go="${id}"><span class="ag-switch-ico" aria-hidden="true">${AG_GLYPH[p.id] || ''}</span><span>${escapeHTML(p.title)}</span></a>`;
    }).join('') + '</nav>';
  }
  function agSpy() {
    const root = document.getElementById('agendaRoot');
    if (!root || !agBuilt) return;
    const bar = root.querySelector('#agSwitch'), secs = [...root.querySelectorAll('.ag-pathway')];
    if (!bar || !secs.length) return;
    const line = bar.getBoundingClientRect().bottom + 24;
    let cur = null;
    secs.forEach(sec => { if (sec.getBoundingClientRect().top <= line) cur = sec.dataset.ag; });
    bar.querySelectorAll('.ag-switch-pill').forEach(a => { if (a.dataset.go === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  function buildAgenda() {
    const root = document.getElementById('agendaRoot');
    if (!root) return;
    if (agBuilt) return;
    const a = agData();
    if (!a) return;                       // the note in the markup stays
    agBuilt = true;
    root.innerHTML = '<div class="ag-body">' + agSwitchHTML(a) + a.pathways.map(agPathwayHTML).join('') + agSourcesHTML(a) + '</div>';
    root.addEventListener('click', agClick);
    root.addEventListener('keydown', agKey);
    window.addEventListener('scroll', agSpy, { passive: true });
    agSpy();
  }

  // ── doing things ───────────────────────────────────────────────────────────
  function agScrollTo(el, block) {
    if (!el || typeof el.scrollIntoView !== 'function') return;
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: block || 'start' });
  }
  function agFlash(el) {
    const root = document.getElementById('agendaRoot');
    if (!root || !el) return;
    clearTimeout(agFlashTimer);
    root.querySelectorAll('.ag-flash').forEach(x => x.classList.remove('ag-flash'));
    el.classList.add('ag-flash');
    agFlashTimer = setTimeout(() => el.classList.remove('ag-flash'), 1800);
  }
  function agSetOpen(art, open) {
    if (!art) return;
    const btn = art.querySelector('.ag-idea-btn'), body = art.querySelector('.ag-idea-body');
    if (!btn || !body) return;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    body.hidden = !open;
    art.classList.toggle('is-open', open);
    if (!open) agCloseSources(art);       // a source cannot stay open under a paragraph that is no longer there
  }

  // Sources: one drawer open at a time, created the first time its number is pressed, under the paragraph (or list item) that cites it.
  function agCloseSources(within) {
    const root = document.getElementById('agendaRoot');
    if (!root) return;
    (within || root).querySelectorAll('.ag-source').forEach(box => { box.hidden = true; });
    (within || root).querySelectorAll('.ag-ref[aria-expanded="true"]').forEach(r => r.setAttribute('aria-expanded', 'false'));
  }
  function agToggleSource(ref) {
    const a = agData();
    if (!a) return;
    const n = ref.dataset.note, wasOpen = ref.getAttribute('aria-expanded') === 'true';
    agCloseSources();
    if (wasOpen || !a.notes[n]) return;
    let box = document.getElementById('ag-src-' + n);
    if (!box) {
      box = document.createElement('div');
      box.className = 'ag-source';
      box.id = 'ag-src-' + n;
      box.setAttribute('role', 'note');
      box.innerHTML = `<div class="ag-source-head"><span class="ag-kicker">Source ${n}</span><button type="button" class="about-link ag-source-close">Close</button></div>`
        + `<div class="ag-source-text">${agNote(a.notes[n])}</div><a class="ag-source-all ag-go" href="#brief/sources" data-go="sources">All sources</a>`;
      (ref.closest('.ag-p, .ag-li-text') || ref).insertAdjacentElement('afterend', box);
    }
    box.hidden = false;
    ref.setAttribute('aria-expanded', 'true');
    ref.setAttribute('aria-controls', box.id);
  }
  // From the Sources list back to the passage: open the source, bring the paragraph into view and mark it for a moment.
  function agShowRef(n) {
    const ref = document.querySelector('#agendaRoot .ag-ref[data-note="' + n + '"]');
    if (!ref) return;
    agCloseSources();
    agToggleSource(ref);
    const block = ref.closest('.ag-p, .ag-li-text') || ref;
    agScrollTo(block, 'center');
    agFlash(block);
    ref.focus({ preventScroll: true });
  }

  // The router's #brief/<id>, and the one in-page link (a source drawer's "All sources"). An id is a pathway, an idea or "sources"; anything else returns '' (a stale link),
  // and the caller decides what the address bar says. { quiet: true } leaves the address bar to the router, which is already rewriting it.
  function agendaGo(id, opts) {
    if (!/^[a-z0-9-]+$/.test(id || '')) return '';
    buildAgenda();
    const root = document.getElementById('agendaRoot');
    const el = agBuilt && root.querySelector('[data-ag="' + id + '"]');
    if (!el) return '';
    if (id === 'sources') agSetOpen(root.querySelector('#ag-sources-card'), true);
    agScrollTo(el, 'start');
    if (el.dataset.agKind === 'idea') { el.focus({ preventScroll: true }); agFlash(el); }   // an idea is always drawn: the link scrolls to it, puts focus there and marks it for a moment
    if (!(opts && opts.quiet)) history.replaceState(null, '', '#brief/' + id);
    return id;
  }

  const root0 = () => document.getElementById('agendaRoot');
  function agClick(e) {
    const t = e.target;
    const go = t.closest('.ag-go');
    if (go) {
      // A modified click (a new tab, a new window) keeps the anchor's own address.
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      agendaGo(go.dataset.go);
      return;
    }
    const ref = t.closest('.ag-ref');
    if (ref) { agToggleSource(ref); return; }
    const shut = t.closest('.ag-source-close');
    if (shut) {
      const box = shut.closest('.ag-source'), ref2 = box && document.querySelector('#agendaRoot .ag-ref[aria-controls="' + box.id + '"]');
      agCloseSources();
      if (ref2) ref2.focus();
      return;
    }
    const head = t.closest('.ag-idea-btn');          // the Sources row is the only accordion left
    if (head) { const art = head.closest('.ag-idea'); agSetOpen(art, !art.classList.contains('is-open')); return; }
    const back = t.closest('.ag-back');
    if (back) { agShowRef(+back.dataset.note); return; }
  }
  function agKey(e) {
    if (e.key !== 'Escape') return;
    const box = document.querySelector('#agendaRoot .ag-source:not([hidden])');
    if (!box) return;
    const ref = document.querySelector('#agendaRoot .ag-ref[aria-controls="' + box.id + '"]');
    agCloseSources();
    if (ref) ref.focus();
  }
