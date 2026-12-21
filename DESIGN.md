# Design

Concert Radar looks like the sign outside a music venue: a tiled wall, a lit letter board in a metal frame, loose letters standing on rails, and one red enamel sign for the thing to do. By day the glass is white and the letters are black. At night the glass is dark and the letters are lit.

Tokens and classes are in `src/app/globals.css`. This file says how to use them.

## Rules

- **Everything important is on a board.** Shows, artists and messages go on a `.board`. The wall (`.tile`) runs behind the whole page; no pale page sections.
- **Letters stand on rails and fill them.** `<Letters>` picks the letter width from the length of the text (`src/lib/letters.ts`), so a short name is wide and a long one is narrow. Never set a font size by hand to make a name fit.
- **Big letters are for artists, dates and two or three words of news.** Everything else is ordinary Archivo.
- **Red means two things:** when a show is, and the main action. One `.btn-sign` per screen; other buttons are plain `.btn`.
- **Rails and boards never move. Only letters do.** They go up one at a time, once, when their text is new: `<Letters putUp={0}>`. Used on the landing sign, the example board and the next show.
- **With reduced motion everything is in place at once.**

## Colour

| Token | Day | Night | Use |
|---|---|---|---|
| `--tile` | `#0c5a57` | `#0a1d1c` | the wall |
| `--board` | `#eff4ec` | `#101514` | the glass |
| `--frame` | `#1d2725` | `#050808` | metal frame |
| `--letter` | `#141614` | `#ffe8b3` | big letters |
| `--red-letter` | `#c4131f` | `#ff6552` | dates and news |
| `--red` | `#c4131f` | `#c4131f` | the enamel sign |
| `--ink`, `--ink-soft` | on boards | | text |
| `--tile-ink`, `--tile-soft` | on the wall | | text |

The system setting decides day or night; the switch in the header overrides it.

## Type

Archivo, one variable font. Weight 900 in capitals for letters, with widths from 62% to 125%. Weight 800 to 900 for headings, 400 to 700 for text. Text is never smaller than 14px.

## Layout

- Mobile first. Page changes happen at 768px, boards change at a container width of 44rem.
- On phones a show is a name on a rail with the details under it. On wider boards it is one line: date, artist, venue.
- On phones the menu is a bar at the bottom.

## States

- Empty, failed, refused and not found all use `<Notice>`: two or three words on the sign, one plain sentence, one way forward.
- A postponed show has its date struck through and says "Postponed" in red. Its board says "Postponed" where the countdown would be.
- A pressed link pulses until its page is ready.

## Emails

The same sign in tables and inline styles (`src/lib/email.ts`), with the condensed fonts mail apps already have.
