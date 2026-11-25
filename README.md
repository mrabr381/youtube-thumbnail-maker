![YouTube Thumbnail Maker](assets/hero.svg)

[![GitHub stars](https://img.shields.io/github/stars/mrabr381/youtube-thumbnail-maker?style=social)](https://github.com/mrabr381/youtube-thumbnail-maker)
[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/muhammadabubakar)

# YouTube Thumbnail Maker

> A thumbnail that gets clicked — pick a style, type your words, download it.

![YouTube Thumbnail Maker in action — the live preview with the sample title "I Built a $100 vs $10,000 Gaming Setup" on the Shock / Bold template](assets/screenshot.png)

*The tool in action: the thumbnail canvas with the sample title, template picker and background swatches on the left.*

![Demo — switching templates and typing a new title updates the thumbnail live](assets/demo.gif)

*Demo (5 s): switching to the Big Number template, typing a new title, then switching to Question Hook — the preview updates live.*

**Live demo:** https://mrabr381.github.io/youtube-thumbnail-maker/

## What it does

Pick one of 5 YouTube-specific templates, type your title, drag the
text where you want it, and download a **1280 × 720 PNG** — the size
YouTube recommends for thumbnails. The preview is exactly what you
download. No account, no upload, no install.

## Templates

- **Shock / Bold** — huge bold title across the centre.
- **Big Number** — one giant number or amount, title underneath.
  It pulls the number out of your title automatically
  (e.g. `$10,000` from "I Built a $100 vs $10,000 Gaming Setup").
- **Before / After Split** — split screen with BEFORE and AFTER labels.
- **Minimal** — small clean title, lots of breathing room.
- **Question Hook** — big "?" with a curiosity-gap title.

Backgrounds are solid colours and gradients generated in code —
8 to choose from. Text colour and size are adjustable, and the
title can be dragged anywhere on the preview.

## How to use

1. Open the demo link above (or open `index.html` in a browser).
2. Pick a template and a background.
3. Type your title — the example
   "I Built a $100 vs $10,000 Gaming Setup" is pre-filled so you
   can try it in one click.
4. Drag the text on the preview to move it.
5. Click **Download PNG (1280 × 720)**.

## Run it locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

No build step, no server code, no API keys. It is one static page
(`index.html`) plus `logic.js`, the layout maths shared with the tests.

## Tests

```sh
npm test
```

Node's built-in test runner checks the layout maths for every
template, text wrapping and font sizing, the 1280 × 720 export
size, drag clamping, and filename handling. The canvas itself
needs a browser, so the tests cover the maths, not the pixels.
CI runs the same command on every push (`.github/workflows/ci.yml`).

## Honest limits

- **Canva already does this well.** Canva Pro is $18/month or
  $144/year, and Canva Free already makes good thumbnails. The
  only edge here is YouTube-specific templates and no signup.
- No photos, no image upload, no fonts to choose from — backgrounds
  and text only, by design.
- Text is drawn with your browser's built-in fonts, so the exact
  look can vary slightly between browsers.
- No saving or history: close the tab and your thumbnail is gone
  unless you downloaded it.

## Files

- `index.html` — the whole tool (open it, it works).
- `logic.js` — templates, text boxes, wrapping, filenames.
- `tests/test.js` — Node tests for the logic above.
- `assets/hero.svg` — banner image used at the top of this README.
- `assets/screenshot.png`, `assets/demo.gif` — screenshot and demo GIF used in this README.

## Licence

MIT — use it, change it, ship it.
