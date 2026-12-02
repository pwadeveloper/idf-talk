# UX design and AI · IxDF Birmingham, 3 December 2026

A talk deck that is a web page. 28 slides, keyboard-driven, with a presenter
window for a second screen.

## Running it

Open `index.html` in a browser. That's it, no build step, no dependencies.
For the live demos and the presenter window to behave, serve it rather than
opening the file directly:

    python3 -m http.server 8080      # then open http://localhost:8080

## Two screens

1. Open the deck on the screen the students see, press `F` for fullscreen.
2. Press `P` (or click **Notes ⧉** bottom right). A second window opens with
   the presenter view: the notes for the current slide, a live preview, the
   next slide's title, the session timer and a countdown to the hour.
3. Drag that window to your own screen.

Either window drives the other, arrow keys, the on-screen buttons, and the
timer all stay in step. If pop-ups are blocked, just open `notes.html`
yourself in a second window; it links up on its own.

## Keys

| Key | Does |
| --- | --- |
| `←` `→` or space | Move between slides (a presenter clicker sends these) |
| `P` | Open the presenter window |
| `N` | Notes overlay on the deck itself, for a one-screen setup |
| `T` | Start / pause the session timer |
| `F` | Fullscreen |
| `R` | Back to slide 1 |
| `1`–`4`, `0` | On the "four default looks" slide, flip the looks |

## Pictures

Drop files into `images/` with these exact names and they appear. Any slot
without a file shows the filename it's waiting for, so nothing goes missing
silently.

| File | Where it lands |
| --- | --- |
| `cover.jpg` | Right-hand panel of the title slide, your headshot |
| `detail-1.jpg` `detail-2.jpg` | Slide 06, The Film & Content School Africa |
| `focus-1.jpg` `focus-2.jpg` | Focus on desktop and on a phone |
| `detail-3.jpg` `detail-4.jpg` | The granular craft slides in Part 02 |
| `slop-paper/launch/dash/dev.jpg` | The four default AI looks, for the comparison |
| `tobi-article.jpg` | The skill slide in Part 03, Tobi's "AI Slop" article |
| `tobi-article-2.jpg` | The critique-pass slide, Tobi's "Real Studio" article |
| `detail-5.jpg` | Wandar's landing page, the "decided" half of the comparison |
| `research.jpg` `personas.jpg` | Abi, interviews and the personas built from them (Part 02) |
| `flow.jpg` | Abi, the information architecture (Part 04) |
| `studio.jpg` | Spare landscape frame |
| `lms-desktop.jpg` `lms-phone.jpg` | Spare, the KayKav LMS |
| `work-1.jpg` … `work-6.jpg` | Picture tiles on the draggable work canvas |

JPG or PNG both work; the names just need to match. Landscape files for the
full-bleed slides, roughly square or portrait for the tiles.

## Files

    index.html   the deck
    notes.html   the presenter window
    deck.css     all styling
    deck.js      navigation, the work canvas, the demos, presenter sync
    sync.js      links the two windows (BroadcastChannel + window messaging)
    images/      your pictures

## Publishing to GitHub Pages

Push this folder to a repo, then in **Settings → Pages** set the source to
`main` / root. The deck will be at `https://<user>.github.io/<repo>/` and the
presenter window at `/notes.html`.
