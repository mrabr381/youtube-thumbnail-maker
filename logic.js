'use strict';
/*
 * youtube-thumbnail-maker — pure layout / maths logic.
 * No DOM, no canvas, no browser APIs here, so Node can test it.
 * index.html loads this file and uses the same functions to draw.
 */
var EXPORT_WIDTH = 1280;
var EXPORT_HEIGHT = 720;

var TEMPLATES = [
  { id: 'shock', name: 'Shock / Bold', description: 'Huge bold title across the centre.' },
  { id: 'big-number', name: 'Big Number', description: 'One giant number or word, title underneath.' },
  { id: 'before-after', name: 'Before / After Split', description: 'Split screen with BEFORE and AFTER labels.' },
  { id: 'minimal', name: 'Minimal', description: 'Small clean title, lots of breathing room.' },
  { id: 'question', name: 'Question Hook', description: 'Big “?” with a curiosity-gap title.' }
];

var BACKGROUNDS = [
  { id: 'midnight', name: 'Midnight', type: 'solid', colors: ['#0f172a'] },
  { id: 'crimson', name: 'Crimson', type: 'solid', colors: ['#b91c1c'] },
  { id: 'sunset', name: 'Sunset', type: 'gradient', colors: ['#f97316', '#db2777'] },
  { id: 'ocean', name: 'Ocean', type: 'gradient', colors: ['#0369a1', '#0ea5e9'] },
  { id: 'royal', name: 'Royal', type: 'gradient', colors: ['#4c1d95', '#7c3aed'] },
  { id: 'forest', name: 'Forest', type: 'gradient', colors: ['#14532d', '#16a34a'] },
  { id: 'gold', name: 'Gold', type: 'gradient', colors: ['#92400e', '#f59e0b'] },
  { id: 'graphite', name: 'Graphite', type: 'solid', colors: ['#1f2937'] }
];

var TEXT_COLOURS = [
  { id: 'white', name: 'White', value: '#ffffff' },
  { id: 'yellow', name: 'Yellow', value: '#facc15' },
  { id: 'black', name: 'Black', value: '#111827' },
  { id: 'red', name: 'Red', value: '#ef4444' }
];

function clamp(n, min, max) {
  if (typeof n !== 'number' || isNaN(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function getTemplates() { return TEMPLATES.slice(); }
function getTemplate(id) {
  for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i];
  return null;
}
function getBackgrounds() { return BACKGROUNDS.slice(); }
function getBackground(id) {
  for (var i = 0; i < BACKGROUNDS.length; i++) if (BACKGROUNDS[i].id === id) return BACKGROUNDS[i];
  return BACKGROUNDS[0];
}
function exportDimensions() { return { width: EXPORT_WIDTH, height: EXPORT_HEIGHT }; }

/*
 * Text box for a template, in canvas pixels.
 * All geometry is a fraction of W/H, so a 640x360 preview scales exactly
 * like the 1280x720 export. Returns { title, extra } where extra holds
 * the template's second element (giant number, "?" , split labels).
 */
function getTextBox(templateId, W, H) {
  W = W || EXPORT_WIDTH;
  H = H || EXPORT_HEIGHT;
  var id = getTemplate(templateId) ? templateId : 'shock';
  if (id === 'shock') {
    return {
      title: { x: W * 0.06, y: H * 0.16, width: W * 0.88, height: H * 0.68, fontSize: Math.round(H * 0.155), align: 'center', maxLines: 3 },
      extra: null
    };
  }
  if (id === 'big-number') {
    return {
      title: { x: W * 0.06, y: H * 0.52, width: W * 0.88, height: H * 0.40, fontSize: Math.round(H * 0.105), align: 'left', maxLines: 2 },
      extra: { kind: 'big-number', x: W * 0.06, y: H * 0.04, width: W * 0.88, height: H * 0.44, fontSize: Math.round(H * 0.36), align: 'left' }
    };
  }
  if (id === 'before-after') {
    return {
      title: { x: W * 0.05, y: H * 0.66, width: W * 0.90, height: H * 0.28, fontSize: Math.round(H * 0.10), align: 'center', maxLines: 2 },
      extra: {
        kind: 'before-after', splitX: W / 2,
        before: { x: W * 0.05, y: H * 0.05, width: W * 0.40, height: H * 0.10, fontSize: Math.round(H * 0.07), align: 'left', label: 'BEFORE' },
        after: { x: W * 0.55, y: H * 0.05, width: W * 0.40, height: H * 0.10, fontSize: Math.round(H * 0.07), align: 'right', label: 'AFTER' }
      }
    };
  }
  if (id === 'minimal') {
    return {
      title: { x: W * 0.07, y: H * 0.60, width: W * 0.60, height: H * 0.30, fontSize: Math.round(H * 0.085), align: 'left', maxLines: 3 },
      extra: null
    };
  }
  // question
  return {
    title: { x: W * 0.06, y: H * 0.16, width: W * 0.58, height: H * 0.68, fontSize: Math.round(H * 0.125), align: 'left', maxLines: 3 },
    extra: { kind: 'question', x: W * 0.66, y: H * 0.10, width: W * 0.28, height: H * 0.70, fontSize: Math.round(H * 0.55), align: 'center', label: '?' }
  };
}

// Rough width estimate (0.58 x fontSize per char) — only a fallback
// when no real canvas measure function is supplied.
function estimateTextWidth(text, fontSize) {
  return String(text).length * fontSize * 0.58;
}

// Greedy word wrap. measure(text, fontSize) -> width in px.
// Returns an array of lines; a single over-long word is kept whole
// on its own line rather than dropped.
function wrapText(text, maxWidth, fontSize, measure) {
  var clean = sanitizeTitle(text);
  if (!clean) return [];
  var measureFn = measure || function (t) { return estimateTextWidth(t, fontSize); };
  var words = clean.split(/\s+/);
  var lines = [];
  var line = '';
  for (var i = 0; i < words.length; i++) {
    var trial = line ? line + ' ' + words[i] : words[i];
    if (measureFn(trial) <= maxWidth || !line) {
      line = trial;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Shrink fontSize until the text wraps to maxLines lines (or hits minSize).
// measureForSize(text, size) -> { lines, width } is supplied by the caller;
// in tests a stub is used, in the browser ctx.measureText.
function fitFontSize(text, maxWidth, maxLines, startSize, minSize, measureForSize) {
  var size = startSize;
  minSize = minSize || 24;
  while (size > minSize) {
    var result = measureForSize(text, size);
    if (result.lines <= maxLines && result.width <= maxWidth * maxLines) return size;
    size -= 4;
  }
  return minSize;
}

// First token of the title, for the Big Number template
// ("$10,000" from "I Built a $100 vs $10,000 ...", "30" from "30 Days...").
// Falls back to the first word, upper-cased, max 8 chars.
function bigNumberText(title) {
  var clean = sanitizeTitle(title);
  if (!clean) return '100%';
  var words = clean.split(/\s+/);
  for (var i = 0; i < words.length; i++) {
    if (/[\d$£€%]/.test(words[i])) return words[i].replace(/[^0-9$£€%,.]/g, '').slice(0, 8) || words[i].toUpperCase();
  }
  return words[0].toUpperCase().slice(0, 8);
}

function sanitizeTitle(title) {
  return String(title == null ? '' : title).replace(/\s+/g, ' ').trim().slice(0, 120);
}

// "I Built a $100 vs $10,000 Gaming Setup" -> "i-built-a-100-vs-10-000-gaming-setup.png"
function buildFilename(title) {
  var clean = sanitizeTitle(title).toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50)
    .replace(/-$/g, '');
  if (!clean) clean = 'youtube-thumbnail';
  return clean + '.png';
}

// Drag maths: new text offset, clamped so the title box stays on-canvas.
function dragOffset(startOffset, dx, dy, box, W, H) {
  W = W || EXPORT_WIDTH;
  H = H || EXPORT_HEIGHT;
  var nx = clamp(startOffset.x + dx, -box.x, W - box.x - box.width);
  var ny = clamp(startOffset.y + dy, -box.y, H - box.y - box.height);
  return { x: Math.round(nx), y: Math.round(ny) };
}

var api = {
  EXPORT_WIDTH: EXPORT_WIDTH, EXPORT_HEIGHT: EXPORT_HEIGHT,
  TEMPLATES: TEMPLATES, BACKGROUNDS: BACKGROUNDS, TEXT_COLOURS: TEXT_COLOURS,
  clamp: clamp, getTemplates: getTemplates, getTemplate: getTemplate,
  getBackgrounds: getBackgrounds, getBackground: getBackground,
  exportDimensions: exportDimensions, getTextBox: getTextBox,
  estimateTextWidth: estimateTextWidth, wrapText: wrapText,
  fitFontSize: fitFontSize, bigNumberText: bigNumberText,
  sanitizeTitle: sanitizeTitle, buildFilename: buildFilename,
  dragOffset: dragOffset
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.ThumbnailLogic = api;
