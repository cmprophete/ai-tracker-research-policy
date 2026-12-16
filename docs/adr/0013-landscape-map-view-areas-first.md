# The Landscape gets a Map view: the areas first, then a chosen area's policies

**Status:** accepted (2026-12-16; the owner: "set up another view called map that shows how all policies are linked together", then, after four sketches, "Yes, build it like that"). It is not the Links view of [0008](0008-policy-links-view-follow-the-links.md), which [0012](0012-links-view-removed.md) removed the day before.

**Context.** There was no view of how the policies connect as a whole. Four ways to draw all 33 policies at once were sketched on real data (a grid, a circle, a network, and a list of names), and the owner found each of the first three hard to read, the grid for its tiny cells, the circle and the network for their cut-off labels and tangle of lines.

**Decision.** The Landscape's switch is Map, Compare, All (the owner's order), and it still opens on All. The Map shows the four areas as boxes, with a line between two areas for the policies linked across them (the line's thickness and its number are how many links, works well with and competes with together), and the number of links inside each area in its box. Choosing an area lists its policies in a white card under the boxes, each with what it works well with and what it competes with as chips, a chip for a policy in another area naming that area. A policy's name opens its card; a chip opens that pair in Compare. The address is `#map` (anything after `#map/` is ignored; the area chosen is not in the address).

- **Where the links come from.** `polCmpIndex()` in `src/js/30-policy-compare.js`, the same reader Compare uses, so the two views cannot disagree. Nothing is added to the data.
- **Why not all the policies at once.** Never more than the boxes and one area's policies are on screen (5 to 12 rows on the data of 2026-12-16), which is what made it readable where the three whole-graph sketches were not.
- **Files.** `src/js/31-policy-linkmap.js` (drawn once, on first open, like Compare), a block at the end of the Compare section of `src/styles/policy.css`, the third button and the view switch in `src/js/20-cite-export.js`, `#map` in `src/js/40-router.js`, the masthead blurb `policyLinkMap` in `src/js/70-render.js`, and a block named "Landscape: the Map view" in `tests/interactions.js`. `tests/routes.js` records `#map` and `#map/anything` (46 routes).

**Consequences.**

- The Map reads the whole link list on first open; it is cheap (a few dozen pairs).
- The area boxes sit clockwise from the top left in the Landscape's own (alphabetical) order, so which pairs of areas are drawn with a short line and which cross is a result of that order and of there being four areas; with another number of areas the boxes fall back to two columns, still joined by lines.
