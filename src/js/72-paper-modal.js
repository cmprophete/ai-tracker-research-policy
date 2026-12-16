  // ── Paper pop-outs (the owner, 2026-12-16) ─────────────────────────────────────────────────────────────
  // The Fact Bank's "View Summary" and the Papers list's "See N facts from this paper" no longer take the reader to the other tab: each opens a dialog over the page they are on. The summary is the
  // open Papers card's own body (buildSourceBody), so the two read the same; the facts are the paper's facts in the Fact Bank, strongest first. The links keep their hrefs, so a shared address
  // (#entry/<id>, #fact-bank/<paper id>) and a click with the keyboard modifier for a new tab still land where they always did (the router), and nothing here touches the address bar.
  const paperModal = document.getElementById('paperModal');
  function paperModalOpen(title, metaHTML, bodyHTML) {
    if (!paperModal.classList.contains('open')) paperModal._lastFocus = document.activeElement;
    document.getElementById('paperModalTitle').textContent = title;
    document.getElementById('paperModalMeta').innerHTML = metaHTML;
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
    const when = new Date(entry.date + 'T00:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
    return `${sourceByline(entry)} · ${when}`;
  }
  function openPaperSummary(id) {
    const entry = RESEARCH_DATA.find(r => r.id === +id);
    if (!entry) return false;
    const body = paperModalOpen(entry.title.replace(/<[^>]*>/g, ''), paperModalMeta(entry), `<div class="pm-summary" data-entry-id="${entry.id}">${buildSourceBody(entry)}</div>`);
    paintFactsLink(body.querySelector('.pm-summary'));
    return true;
  }
  function openPaperFacts(id) {
    const entry = RESEARCH_DATA.find(r => r.id === +id);
    if (!entry || typeof FACT_BANK === 'undefined') return false;
    const facts = FACT_BANK.filter(f => +f.paperId === entry.id).sort((a, b) => b.political - a.political || b.truth - a.truth);
    const items = facts.map(f => {
      const kws = (f.keywords || []).map(k => escapeHTML(KW_LABELS[k] || k)).join(', ');
      const kind = [escapeHTML(EV_LABELS[f.evidenceType] || f.evidenceType || ''), f.foundational ? 'Foundational source' : '', kws].filter(Boolean).join(' · ');
      const caution = f.truth <= 2;
      return `<li class="pm-fact">
        <blockquote class="pm-quote">${escapeHTML(f.fact)}</blockquote>
        <p class="pm-kind">${kind}</p>
        <p class="pm-kind">Political noteworthiness ${escapeHTML(f.political)} of 5 · Truth ${escapeHTML(f.truth)} of 5${caution ? ' · Use with caution' : ''}</p>
        ${f.caveat ? `<div class="pm-take${caution ? ' warn' : ''}"><span class="pm-take-label">Take note</span>${escapeHTML(f.caveat)}${f.suggestedUse ? `<br><br><span class="pm-take-label">Suggested use</span>${escapeHTML(f.suggestedUse)}` : ''}</div>` : ''}
      </li>`;
    }).join('');
    paperModalOpen(entry.title.replace(/<[^>]*>/g, ''), `${paperModalMeta(entry)} · ${facts.length} ${facts.length === 1 ? 'fact' : 'facts'}`,
      `<ul class="pm-facts">${items}</ul><div class="src-actions pm-back"><button class="cite-act cite-act--link" type="button" data-pm-summary="${entry.id}">Read the summary</button></div>`);
    return true;
  }
  // One delegated listener for the page. A modified click (new tab, new window) is left to the browser.
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const back = e.target.closest('[data-pm-summary]');
    if (back) { e.preventDefault(); openPaperSummary(back.dataset.pmSummary); return; }
    const a = e.target.closest('a[href]');
    if (a) {
      const href = a.getAttribute('href') || '';
      let m;
      if ((m = /^#entry\/(\d+)$/.exec(href)) && a.closest('#factBankArea')) { if (openPaperSummary(m[1])) e.preventDefault(); return; }
      if ((m = /^#fact-bank\/(\d+)$/.exec(href)) && a.classList.contains('src-facts')) { if (openPaperFacts(m[1])) e.preventDefault(); return; }
    }
    const act = e.target.closest('#paperModal button[data-fmt]');
    if (act) { const id = +act.closest('.pm-summary').dataset.entryId; copyText(summaryWithCitation(RESEARCH_DATA.find(r => r.id === id)), act); }
  });
  document.getElementById('paperModalClose').addEventListener('click', closePaperModal);
  paperModal.addEventListener('click', e => { if (e.target === paperModal) closePaperModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && paperModal.classList.contains('open')) closePaperModal(); });
