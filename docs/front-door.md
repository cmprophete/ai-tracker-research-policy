# The front door (About)

The About view is the page the site opens on, and the site title links back to it (`#about`). It is the front door: the three parts of
the dashboard as three bands (Research, Policy, Government action), each with the team's question and the few paragraphs under it, a
tile for each tab, and a note on how the part is built. A tile says what is in its tab: a line of numbers and a small picture, drawn
from the data when the page opens.

The owner chose the arrangement on 2026-12-14 from ten mockups (the fourth, "Tiles", refined), and asked at the same moment for six
edits to the words (below). The mockups were kept outside the repository, in a second working copy; this page is the built version of
the last one, and its words and numbers were compared with the mockup's line by line.

| File | What it holds |
|---|---|
| `src/views/50-about.html` | The markup and the team's words: the lede, one opening paragraph, then for each band its question, its paragraphs (folded under a Read more pill on a phone), its tiles and its "How this section is built." note; the credit and the contact line at the end. |
| `src/styles/frontdoor.css` | The bands, the tiles, the bars, the US/international bar, the small map, the Read more fold. Scoped to `#aboutArea`. The colour tokens are the Government action tab's (`legislation.css` declares them on `#aboutArea` as well), so a map's shades are the tab's. |
| `src/js/66-front-door.js` | `buildFrontDoor()`, called from `setView('about')` the first time About is shown (as `buildAgenda` is for the Brief). It reads the data, draws each tile's line and picture, folds the paragraphs on a phone and makes a click on the map follow the tile's link. |
| `tests/interactions.js` | The About block (the structure and the team's words, pinned) and `frontDoorTests` (every number held to its tab, loading, missing data). |
| `tests/dom.js` | `requestIdleCallback` is queued, not run: `runIdle(w)` runs what the page queued, `until(cond)` waits for a condition. |

## Whose words are whose

- **The team's:** the lede, the opening paragraph, each band's question, paragraphs and "How this section is built." note, and the
  credit. Change them only at the owner's word, and change the pinned text in `tests/interactions.js` with them. The Research and
  Policy copy is hers; the Government action copy was drafted for her to edit.
- **Drafted for the owner to confirm:** the small wording on the tiles and around them: Read more, "Most common topics", "Newest
  added", "Start with a pathway", "Policies by area", the line under the map ("Darker states have more bills. Most: ..."),
  "Everything together", and the contact sentence ("Questions or corrections? Email ..."). The contact address is the team's own,
  given by the owner on 2026-12-14; the line is on the front door only.
- **Nothing a tile says is typed.** Every number, name and date is worked out from the data files when the view is drawn, by the rule
  the tab itself uses (next section), and the tests hold each tile to its tab. A piece whose data is missing is hidden with the
  caption that labels it (the `hidden` attribute, and `#aboutArea [hidden] { display: none !important }`), never shown with a
  stand-in figure.

## The six edits of 2026-12-14

1. The Policy paragraph that began "Our policy map includes nearly every idea" was removed.
2. The last sentence of the Research note (the one about terminal-based AI tools) was removed.
3. The last two sentences of the Government action note (the weekly refresh of the bills, and "Topics are our reading") were removed.
4. The opening blurb was replaced by the owner's text: one paragraph, "The AI transition is one of the most challenging
   transformations of our times. ...". The two marked phrases of the old blurb stay marked.
5. The Fact Bank's "Pilot release" notice was removed. It was on the Fact Bank tab, never on About; the hairline under that tab's
   introduction, which the notice used to carry, is now on `.intro-text` in `src/styles/policy.css`.
6. A contact line was added at the foot of the front door.

## Where each number comes from

| Tile | What it says | From (the tab's own rule) |
|---|---|---|
| Fact Bank | "N facts from M papers"; the six commonest topics, each with its count | The facts of approved papers (`FACT_BANK` filtered to papers in `RESEARCH_DATA`), as the Fact Bank tab's result line counts them; topics by count, named by `KW_LABELS`. Needs `data/fact-bank-data.js`. |
| Papers | "N papers"; US against international; the two papers added last | `RESEARCH_DATA`; a paper with no geography is a US one, as in the Papers tab's Region filter; newest by `added` (falling back to `date`), the higher id first when added the same day. That is not the Papers list's "Newest first", which goes by publication date. |
| Brief | "Becky Chao's April 2026 brief: N pathways, M ideas"; a pill for each pathway (`#brief/<id>`) | `agData()`, `agCounts()` and `agWhen()` in `src/js/35-agenda.js`. |
| Landscape | "N policies in M areas"; a bar for each area | `policyMapCounts()` and `policyAreasInOrder()` (areas by name); an archived policy is already out of `POLICY_DATA`. |
| Government action | A map, and "N bills, read <date>" | `legGet.listed()`, what the Legislation section lists with nothing chosen; the map counts the state bills on the map by state and shades them by `legSteps`, the thirds the tab's map uses; the date is the newest `read` of the two feeds, the tab's "Last updated". Needs `data/legislation-bills.js`. |
| Executive orders (a link in that tile) | "N executive orders, read through <date>" | `enfRowsOf` of the orders list; the date is the newest order the Federal Register reader saw. |
| Enforcement and cases (a link in that tile) | "N entries, checked <date>" | The actions and the key cases, the one list; the date is the newest `asOf`. |

A date is written as the Government action tab writes it (`legDateLong`) with non-breaking spaces, so a narrow tile wraps before the
month and never inside a date.

## Loading: the one cost

The front door is drawn once, the first time About is shown, and the site opens on About, so the tiles that need only the data the
page already holds (papers, Brief, Landscape, executive orders, cases) are drawn at once, before the first paint.

Two files are not in the page: the Fact Bank's (569 KB) and the bills' (472 KB), which `src/js/05-lazy.js` fetches on first use so
that no other tab waits for them. The Fact Bank tile and the Government action tile need them, so once the view is drawn and the
browser is idle (`requestIdleCallback`, with a 2 s limit; a browser without it waits 200 ms) the front door asks for both, through
the same `loadPayload` and `legWhenBills` the tabs use: a file is fetched once, whoever asks first, and a tile whose file is already
there draws from it at once. Until a file arrives the tile is its title, its question and its link.

This is a cost the owner agreed to on 2026-12-14, for live numbers on the first page (asked whether to keep it, she said to keep it), and it is
the one place the page fetches data nobody asked for (about 1 MB, in the background, on the first visit). If it has to go, the alternative is a small generated file of just these
numbers (a new tool and a step in the daily sync), which would also be stale between syncs.

## Changing it

- **A line or a picture.** The markup has a host, `[data-line="key"]` for a line or `[data-fd="key"]` for a picture; `FD_LINES` and
  `FD_VISUALS` in the script say which group it draws in (`static`, `facts` or `bills`), what it reads and how it is written. Read
  from the tab's own helper and never retype a number, and add the check that holds it to its tab to `frontDoorTests`.
- **A tile.** One `li.fd-tile` in a band's `ul.fd-tiles`, with one `a.fd-tile-link` (its `::after` is stretched over the whole tile,
  so every point on a tile is a link), the arrow `.fd-go` (it must not take the pointer: it sits above the link), and any other link
  or the map inside it lifted above the stretched link with `position: relative; z-index: 1`. The owner's pointer found a dead spot
  on the arrow once; the rule is no dead spot anywhere on a tile.
- **The fold.** Under 700 px wide each band's paragraphs sit under a Read more pill (`.fd-more`); the pills exist only once the script
  has run (`.fd-js` on `#aboutArea`), so with scripts off every paragraph shows.

## What the tests see, and what they do not

`frontDoorTests` runs in jsdom: that the numbers are the tabs' numbers (each tile is read against the tab it points at), that the
files are asked for once and only when idle, that the tiles fill in as the files arrive, and that missing data leaves nothing
behind. jsdom has no layout, hover, focus ring, pointer hit-testing or motion, so those were checked in a real browser when the
page was built (every point of every tile on a link, the arrows, the Read more pills, reduced motion, widths from 320 to 1440 px)
and are not pinned by a test in the repository.
