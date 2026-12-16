  // ── Paper pop-outs (the owner, 2026-12-16) ─────────────────────────────────────────────────────────────
  // The Fact Bank's "View Summary" and the Papers list's "See N facts from this paper" no longer take the reader to the other tab: each opens a dialog over the page they are on. The summary is the
  // open Papers card's own body (buildSourceBody), so the two read the same; the facts are the paper's facts in the Fact Bank, strongest first, under it. The links keep their hrefs, so a shared address
  // (#entry/<id>, #fact-bank/<paper id>) and a click with the keyboard modifier for a new tab still land where they always did (the router), and nothing here touches the address bar.
  const paperModal = document.getElementById('paperModal');
  function paperModalOpen(title, metaHTML, bodyHTML, dateHTML) {
    if (!paperModal.classList.contains('open')) paperModal._lastFocus = document.activeElement;
    document.getElementById('paperModalTitle').textContent = title;
    document.getElementById('paperModalMeta').innerHTML = metaHTML;
    document.getElementById('paperModalDate').innerHTML = dateHTML || '';
    const body = document.getElementById('paperModalBody');
    body.innerHTML = bodyHTML;
    body.scrollTop = 0;
    paperModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => { const cb = document.getElementById('paperModalClose'); if (cb) cb.focus(); });
    return body;
  }
  function closePaperModal() {
    if (!paperModal.classList.contains('open')) return;
    paperModal.classList.remove('open');
    document.body.style.overflow = '';
    if (paperModal._lastFocus && document.contains(paperModal._lastFocus)) paperModal._lastFocus.focus();
    paperModal._lastFocus = null;
  }
  function paperModalMeta(entry) {
    return sourceByline(entry);   // the name, a comma, the organization, as a Papers row says it (the date is the block at the left)
  }
  function paperModalDate(entry) {
    const m = entry.date ? new Date(entry.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' }) : '';
    return entry.date ? `<span class="src-date" aria-hidden="true"><span class="src-date-m">${m}</span><span class="src-date-y">${entry.date.slice(0, 4)}</span></span>` : '';
  }
  // The surrounding paragraph of each fact is in its own file, loaded the first time it is wanted (the Fact Bank does the same, 80-fact-bank.js): a placeholder shows until it arrives.
  let paperCtxState = typeof FACT_CONTEXT !== 'undefined' ? 'ready' : 'idle';
  function paperCtx(f) {
    if (paperCtxState === 'ready') return FACT_CONTEXT[f.id] || 'No surrounding paragraph is recorded for this fact.';
    if (paperCtxState === 'failed') return 'The surrounding paragraph could not be loaded. Open the source to read it in place.';
    return 'Loading the surrounding paragraph\u2026';
  }
  function paperCtxFill() {
    paperModal.querySelectorAll('.pm-ctx-body').forEach(el => { const f = FACT_BANK.find(x => String(x.id) === el.dataset.fid); if (f) el.textContent = paperCtx(f); });
  }
  function paperCtxLoad() {
    if (paperCtxState !== 'idle') return;
    paperCtxState = 'loading';
    loadPayload('data/fact-bank-context.js').then(() => { paperCtxState = 'ready'; }, () => { paperCtxState = 'failed'; }).then(paperCtxFill);
  }
  // The source's citation in the Fact Bank's form (author. (year). title. organization.), linked to the original.
  function paperCite(entry) {
    const src = (entry.source || '').trim(), parts = src.split(' \u2014 ');
    const author = parts[0].trim(), org = parts.slice(1).join(' \u2014 ').trim();
    const orgPart = org && org.toLowerCase() !== author.toLowerCase() ? ` ${escapeHTML(org)}.` : '';
    const title = entry.title.replace(/<[^>]*>/g, '');
    const text = `${escapeHTML(author)}${author.endsWith('.') ? '' : '.'} (${entry.date ? entry.date.slice(0, 4) : 'n.d.'}). <em>${escapeHTML(title)}</em>${/[.?!]$/.test(title) ? '' : '.'}${orgPart}`;
    return entry.sourceUrl ? `<a href="${entry.sourceUrl}" target="_blank" rel="noopener noreferrer">${text}</a>` : text;
  }
  // One pop-out holds both (the owner, 2026-12-16: fewer clicks), laid out as a policy card's dialog is: the title and a line under it, the actions at the top right, then sections each under a small label (the
  // summary, the paper's take note, its facts), divided by hairlines. "View Summary" and "See N facts" open the same dialog, the second scrolled to the facts.
  function openPaper(id, toFacts) {
    const entry = RESEARCH_DATA.find(r => r.id === +id);
    if (!entry) return false;
    const s = entry.summary;
    const facts = (typeof FACT_BANK === 'undefined' ? [] : FACT_BANK.filter(f => +f.paperId === entry.id)).sort((a, b) => b.political - a.political || b.truth - a.truth);
    const takeaways = (entry.takeaways || []).map(t => `<li>${t}</li>`).join('');
    const summaryHTML_ = s
      ? `<div class="pol-modal-section"><div class="pol-modal-label">Summary</div><div class="pol-modal-text"><p class="pm-lede">${escapeHTML(s.lede)}</p><p>${escapeHTML(s.body)}</p></div></div>
         ${s.note ? `<div class="pol-modal-section"><div class="pol-modal-label">Take note</div><div class="pol-modal-text">${escapeHTML(s.note)}</div></div>` : ''}`
      : `<div class="pol-modal-section"><div class="pol-modal-label">Key finding</div><div class="pol-modal-text">${entry.keyFinding}</div></div>
         ${takeaways ? `<div class="pol-modal-section"><div class="pol-modal-label">Takeaways</div><ul class="pol-modal-list">${takeaways}</ul></div>` : ''}`;
    const basis = s && s.reviewed ? `<div class="pol-modal-lastreviewed">${escapeHTML(summaryBasis(s))}</div>` : '';
    const items = facts.map(f => {
      const kws = (f.keywords || []).map(k => escapeHTML(KW_LABELS[k] || k)).join(', ');
      const kind = [escapeHTML(EV_LABELS[f.evidenceType] || f.evidenceType || ''), f.foundational ? 'Foundational source' : '', kws].filter(Boolean).join(' · ');
      const caution = f.truth <= 2;
      return `<li class="pm-fact">
        <div class="pol-modal-text pm-quote">${escapeHTML(f.fact)}</div>
        <div class="pm-meta"><p class="pm-kind">${kind}</p>
        <p class="pm-kind pm-rate">Political noteworthiness ${escapeHTML(f.political)} of 5 · ${caution ? `<span class="pm-caution">Truth ${escapeHTML(f.truth)} of 5, use with caution</span>` : `Truth ${escapeHTML(f.truth)} of 5`}</p></div>
        <details class="pm-box pm-why"><summary>How it is rated</summary><div class="pm-ctx-body">
          ${f.politicalWhy ? `<p><strong>Political noteworthiness ${escapeHTML(f.political)} of 5:</strong> ${escapeHTML(f.politicalWhy)}</p>` : ''}
          ${f.truthWhy ? `<p><strong>Truth ${escapeHTML(f.truth)} of 5:</strong> ${escapeHTML(f.truthWhy)}</p>` : ''}
        </div></details>
        <details class="pm-box pm-methods"><summary>Methods and sourcing</summary><div class="pm-ctx-body">
          ${f.methodNote ? `<p><strong>Method:</strong> ${escapeHTML(f.methodNote)}</p>` : ''}
          ${f.provenance ? `<p><strong>Where it comes from:</strong> ${escapeHTML(f.provenance)}</p>` : ''}
          ${f.foundational && f.foundationalWhy ? `<p><strong>Foundational source:</strong> ${escapeHTML(f.foundationalWhy)}</p>` : ''}
          <p><strong>Extracted and rated by:</strong> ${escapeHTML(f.model || 'unrecorded')}${f.added ? ', ' + escapeHTML(f.added) : ''}</p>
        </div></details>
        <details class="pm-ctx pm-box"><summary>Surrounding paragraph</summary><p class="pm-ctx-body" data-fid="${escapeHTML(f.id)}">${escapeHTML(paperCtx(f))}</p></details>
        ${f.caveat ? `<div class="pm-take${caution ? ' warn' : ''}"><span class="pm-take-label">Take note</span>${escapeHTML(f.caveat)}${f.suggestedUse ? `<br><br><span class="pm-take-label">Suggested use</span>${escapeHTML(f.suggestedUse)}` : ''}</div>` : ''}
        <div class="pm-actions"><button class="pm-link" type="button" data-pm-copy="${escapeHTML(f.id)}">Copy fact + citation</button></div>
      </li>`;
    }).join('');
    const factsHTML = facts.length ? `<div class="pol-modal-section" id="paperModalFacts" tabindex="-1"><div class="pol-modal-label">${facts.length} ${facts.length === 1 ? 'fact' : 'facts'} from this paper</div><ul class="pm-facts">${items}</ul></div>` : '';
    // Methods and sourcing are each fact's own (the owner, 2026-12-16); the source's citation is said once, in its own section at the bottom, above the review line.
    const citeHTML_ = `<div class="pol-modal-section"><div class="pol-modal-label">Source</div><div class="pol-modal-text">${paperCite(entry)}</div></div>`;
    paperModal.dataset.entryId = entry.id;
    paperModalOpen(entry.title.replace(/<[^>]*>/g, ''), paperModalMeta(entry), `${summaryHTML_}${factsHTML}${citeHTML_}${basis}`, paperModalDate(entry));
    document.getElementById('paperModalActions').innerHTML =
      (entry.sourceUrl ? `<a class="pol-action-btn" href="${entry.sourceUrl}" target="_blank" rel="noopener noreferrer">Open source ↗</a>` : '') +
      `<button class="pol-action-btn" type="button" data-fmt="summary">Copy citation, facts + summary</button>`;
    paperCtxLoad();
    if (toFacts && facts.length) { const sec = document.getElementById('paperModalFacts'); if (sec) sec.scrollIntoView({ block: 'start' }); }
    return true;
  }
  // One delegated listener for the page. A modified click (new tab, new window) is left to the browser.
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (a) {
      const href = a.getAttribute('href') || '';
      let m;
      if ((m = /^#entry\/(\d+)$/.exec(href)) && (a.closest('#factBankArea') || a.closest('#papersArea .src-head'))) { if (openPaper(m[1], false)) e.preventDefault(); return; }
      if ((m = /^#fact-bank\/(\d+)$/.exec(href)) && a.classList.contains('src-facts')) { if (openPaper(m[1], true)) e.preventDefault(); return; }
    }
    const cp = e.target.closest('#paperModal [data-pm-copy]');
    if (cp) {
      const f = FACT_BANK.find(x => String(x.id) === cp.dataset.pmCopy), entry = RESEARCH_DATA.find(r => r.id === +paperModal.dataset.entryId);
      const tmp = document.createElement('div'); tmp.innerHTML = paperCite(entry);
      copyText(`"${f.fact}"\n\nSource: ${tmp.textContent.trim()}${entry.sourceUrl ? ' ' + entry.sourceUrl : ''}`, cp);
      return;
    }
    const act = e.target.closest('#paperModal button[data-fmt]');
    if (act) {
      // The header button copies the whole pop-out's substance, in the order its label says (the owner, 2026-12-16): the citation, then every fact quoted word for word, then the summary.
      const entry = RESEARCH_DATA.find(r => r.id === +paperModal.dataset.entryId);
      const facts = (typeof FACT_BANK === 'undefined' ? [] : FACT_BANK.filter(f => +f.paperId === entry.id)).sort((a, b) => b.political - a.political || b.truth - a.truth);
      const whole = summaryWithCitation(entry), at = whole.lastIndexOf('\n\nSource: ');   // summaryWithCitation ends with the citation: split it off to lead
      const summary = whole.slice(0, at), cite = whole.slice(at + 2);
      const list = facts.length ? 'Facts from this paper:\n\n' + facts.map((f, i) => `${i + 1}. "${f.fact}"${f.caveat ? '\n   Take note: ' + f.caveat : ''}`).join('\n\n') + '\n\n' : '';
      copyText(cite + '\n\n' + list + 'Summary:\n\n' + summary, act);
    }
  });
  document.getElementById('paperModalClose').addEventListener('click', closePaperModal);
  paperModal.addEventListener('click', e => { if (e.target === paperModal) closePaperModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && paperModal.classList.contains('open')) closePaperModal(); });
