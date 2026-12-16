# The Landscape gets a Map view: one policy at a time, from its area

**Status:** accepted (2026-12-16; the owner: "set up another view called map that shows how all policies are linked together", then, after sketches and a first build, "Yes, rebuild the Map this way"). It is not the Links view of [0008](0008-policy-links-view-follow-the-links.md), which [0012](0012-links-view-removed.md) removed the day before, though it can be walked in the same way.

**Context.** There was no view of how the policies connect as a whole. Five ways to show them were tried on real data on 2026-12-16: a grid, a circle, a network, four area boxes joined by lines with a chosen area's policies listed under them (built, then replaced), and a list of names. The owner found the first four hard to follow: the grid for its tiny cells, the circle and the network for cut-off labels and a tangle of lines, and the four boxes for the rows of rounded link buttons and for having to get from the overview to a policy's links and on to Compare. What she picked was to read the links of one policy at a time.

**Decision.** The Landscape's switch is Map, Compare, All (the owner's order), and it still opens on All. On Map:

- **The areas** are a row of buttons on the switch's own row, in the slot beside the three view buttons (`#polMapSlot`, shown only on Map, as Compare's menus are in theirs: [0010](0010-landscape-switch-row-holds-view-controls.md)). The first area is chosen when the view first opens, so it is never empty.
- **The list** on the left holds the chosen area's policies, alphabetically, each with the number of links it has. Choosing one shows its links. The list is drawn again only when the area changes, so a click in it keeps the keyboard focus where it was.
- **The panel** on the right shows the chosen policy: its title and area, an "Open policy card" link, then "Works well with" and "Competes with" as plain lists. A link to a policy in another area names that area. Under each link is the authors' reason for the pair, exactly as written on the cards (the same sentence once when both cards wrote it), as plain text; a pair with no reason written shows none.
- **A linked policy's name** moves the view to that policy, into its own area if it is in another one, and puts the focus on the panel's heading. **View card** beside it opens that policy's card (it opened the pair in Compare until the owner asked for the card instead). Nothing on the Map opens Compare.
- **The address** is `#map`; anything after `#map/` is ignored, and the area and policy chosen are not in it. The Map has its own masthead blurb (`policyLinkMap` in `src/js/70-render.js`).

**Where the links come from.** `polCmpIndex()` in `src/js/30-policy-compare.js`, the reader Compare uses, so the two views cannot disagree. Nothing is added to the data, and the reasons are the cards' own `why` text, escaped and never reworded, under the rule in [`../policy-card-rules.md`](../policy-card-rules.md).

**Files.** `src/js/31-policy-linkmap.js` (drawn once, on first open, like Compare), the block named "Landscape: the Map view" at the end of the Compare section of `src/styles/policy.css`, the three-button switch, the Map's slot and the view switch in `src/js/20-cite-export.js`, `#map` in `src/js/40-router.js`, and a block of the same name in `tests/interactions.js`. `tests/routes.js` records `#map` and `#map/anything` (46 routes).

**Consequences.**

- The Map shows one policy's links at a time, so it does not show the shape of all the links at once; that is the price of its being readable with 33 policies. The four-box overview with the number of links between areas was dropped for the same reason, and could be added back as a line of text above the list if wanted.
- The first area's first policy is what a first visit shows, so an area with no policies is left out of the row, as the All view leaves it out.
- On a phone the list and the panel stack, and the buttons and links are 44px tall.
