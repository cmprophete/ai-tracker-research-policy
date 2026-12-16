  /* ── Landscape: the Map view (the owner, 2026-12-16) ────────────────────────────────────────────────────────────────────────────────────────────
     How the policies are linked, read one policy at a time: a row of the policy areas, the chosen area's policies as a short list on the left, and on the right the chosen policy's links as two plain lists,
     what it works well with and what it competes with. A linked policy's name moves the view to that policy (into its own area if it is in another), so the reader can walk from policy to policy without leaving
     the page; a small View card button beside it opens that policy's card, as does the Open button under the title.
     It is deliberately not a drawing of all the policies at once, and no longer the four boxes joined by lines it was first built as: a grid, a circle, a network and then that overview were each sketched or
     built on 2026-12-16 and each was hard to follow (docs/adr/0013-landscape-map-view-areas-first.md). The links are read through polCmpIndex() (30-policy-compare.js), as Compare reads them, so the two views
     cannot disagree. The view is drawn once, on first open (renderPolicyLinkMap). Its address is #map; the policy chosen is not in it. */
  let polMapArea = null;     // the id of the area whose policies are listed
  let polMapPolicy = null;   // the id of the policy whose links are shown

  function polMapAreas() {
    return policyAreasInOrder().map(([id, label]) => ({ id, label, policies: POLICY_DATA.filter(p => (policyAreaOf(p) || {}).id === id).sort((a, b) => a.title.localeCompare(b.title)) })).filter(a => a.policies.length);
  }

  function polMapLinks(idx, p, kind) {
    const list = idx.partners(p.id, kind).map(id => POLICY_DATA.find(q => q.id === id)).filter(Boolean);
    if (!list.length) return '<p class="pol-map-none">None recorded.</p>';
    const mine = (policyAreaOf(p) || {}).id;
    return '<ul class="pol-map-links">' + list.map(q => {
      const qa = policyAreaOf(q), other = qa && qa.id !== mine ? ` <span class="pol-map-in">${escapeHTML(qa.label)}</span>` : '';
      // The authors' reasons for the pair, as written on the cards (the same sentence once when both wrote it), shown as plain text and never reworded; a pair with no reason written says nothing.
      const whys = idx.whys(p.id, q.id, kind).map(w => `<p class="pol-map-why">${escapeHTML(w)}</p>`).join('');
      return `<li><div class="pol-map-line"><span><button type="button" class="pol-map-go" data-id="${escapeHTML(q.id)}">${escapeHTML(q.title)}</button>${other}</span>`
        + `<button type="button" class="pol-map-card" data-id="${escapeHTML(q.id)}" aria-label="Open the card for ${escapeHTML(q.title)}">View card</button></div>${whys}</li>`;
    }).join('') + '</ul>';
  }

  function polMapDrawPanel(root) {
    const p = POLICY_DATA.find(x => x.id === polMapPolicy), idx = polCmpIndex();
    const panel = root.querySelector('.pol-map-panel');
    if (!p) { panel.innerHTML = '<p class="pol-map-none">There are no policies to show.</p>'; return; }
    panel.innerHTML = `<h3 class="pol-map-title" tabindex="-1">${escapeHTML(p.title)}</h3>
      <p class="pol-map-area">${escapeHTML((policyAreaOf(p) || {}).label || '')}<button type="button" class="pol-map-open" data-id="${escapeHTML(p.id)}">Open policy card</button></p>
      <h4 class="pol-map-sub">Works well with</h4>${polMapLinks(idx, p, 'pair')}
      <h4 class="pol-map-sub">Competes with</h4>${polMapLinks(idx, p, 'riv')}`;
  }

  // Marks the chosen area's button and policy and draws what follows from them. The list of policies is drawn again only when the area changes, so that a click on one of its buttons keeps the keyboard focus where it was.
  function polMapShow(root, areaId, policyId, opts) {
    const areas = root._areas, area = areas.find(a => a.id === areaId) || areas[0];
    if (!area) return;
    const changed = area.id !== polMapArea;
    polMapArea = area.id;
    polMapPolicy = area.policies.some(p => p.id === policyId) ? policyId : area.policies[0].id;
    root._slot.querySelectorAll('.pol-map-areabtn').forEach(b => { const on = b.dataset.area === polMapArea; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    const list = root.querySelector('.pol-map-list');
    if (changed || !list.hasChildNodes()) {
      list.setAttribute('aria-label', 'Policies in ' + area.label);
      const idx = polCmpIndex();
      list.innerHTML = area.policies.map(p => `<button type="button" class="pol-map-pol" data-id="${escapeHTML(p.id)}" aria-pressed="false">${escapeHTML(p.title)}<span class="pol-map-n" aria-label="${idx.partners(p.id, 'pair').length + idx.partners(p.id, 'riv').length} links">${idx.partners(p.id, 'pair').length + idx.partners(p.id, 'riv').length}</span></button>`).join('');
    }
    list.querySelectorAll('.pol-map-pol').forEach(b => { const on = b.dataset.id === polMapPolicy; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    polMapDrawPanel(root);
    if (opts && opts.focusTitle) { const h = root.querySelector('.pol-map-title'); if (h) h.focus({ preventScroll: false }); }
  }

  // The row of areas is drawn into the slot on the switch's row (policyArea's .pol-subview-slot, shown only on Map), so that it sits in line with the Map, Compare and All buttons; the list and the panel are in the view's own area.
  function renderPolicyLinkMap(container, slot) {
    const areas = polMapAreas();
    container._areas = areas;
    container._slot = slot;
    slot.innerHTML = `<div class="pol-map-areas" role="group" aria-label="Policy area">${areas.map(a => `<button type="button" class="pol-map-areabtn" data-area="${escapeHTML(a.id)}" aria-pressed="false">${escapeHTML(a.label)}</button>`).join('')}</div>`;
    container.innerHTML = '<div class="pol-map-body"><div class="pol-map-list" role="group"></div><section class="pol-map-panel" aria-live="polite"></section></div>';
    slot.addEventListener('click', e => {
      const areaBtn = e.target.closest ? e.target.closest('.pol-map-areabtn') : null;
      if (areaBtn) polMapShow(container, areaBtn.dataset.area, null);
    });
    container.addEventListener('click', e => {
      const t = e.target.closest ? e.target : null;
      if (!t) return;
      const pol = t.closest('.pol-map-pol');
      if (pol) { polMapShow(container, polMapArea, pol.dataset.id); return; }
      const go = t.closest('.pol-map-go');
      if (go) { const q = POLICY_DATA.find(p => p.id === go.dataset.id), qa = q && policyAreaOf(q); if (qa) polMapShow(container, qa.id, q.id, { focusTitle: true }); return; }
      const card = t.closest('.pol-map-card, .pol-map-open');
      if (card) openPolModalById(card.dataset.id);
    });
    polMapShow(container, polMapArea, polMapPolicy);
  }
