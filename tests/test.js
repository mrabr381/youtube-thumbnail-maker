'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

// Stub measure: each char is 0.5 * fontSize wide (deterministic, no canvas).
const stubMeasure = (fontSize) => (text) => text.length * fontSize * 0.5;
const stubMeasureForSize = (text, size) => {
  const lines = L.wrapText(text, 800, size, stubMeasure(size));
  const widest = Math.max(0, ...lines.map((ln) => stubMeasure(size)(ln)));
  return { lines: lines.length, width: widest };
};

test('export is always 1280x720', () => {
  assert.deepEqual(L.exportDimensions(), { width: 1280, height: 720 });
  assert.equal(L.EXPORT_WIDTH, 1280);
  assert.equal(L.EXPORT_HEIGHT, 720);
});

test('there are at least 4 YouTube-specific templates', () => {
  const ids = L.getTemplates().map((t) => t.id);
  assert.ok(ids.length >= 4, `only ${ids.length} templates`);
  for (const id of ['shock', 'big-number', 'before-after', 'minimal']) {
    assert.ok(ids.includes(id), `missing template ${id}`);
  }
  // every template id resolves, unknown ids fall back to shock
  assert.ok(L.getTemplate('shock'));
  assert.equal(L.getTemplate('nope'), null);
  assert.equal(L.getTextBox('nope').title.fontSize, L.getTextBox('shock').title.fontSize);
});

test('every template text box stays inside the 1280x720 canvas', () => {
  for (const t of L.getTemplates()) {
    const box = L.getTextBox(t.id).title;
    assert.ok(box.x >= 0 && box.y >= 0, `${t.id}: negative origin`);
    assert.ok(box.x + box.width <= 1280, `${t.id}: box overflows right`);
    assert.ok(box.y + box.height <= 720, `${t.id}: box overflows bottom`);
    assert.ok(box.fontSize >= 24 && box.fontSize <= 400, `${t.id}: implausible fontSize ${box.fontSize}`);
    assert.ok(box.maxLines >= 1 && box.maxLines <= 3, `${t.id}: maxLines ${box.maxLines}`);
  }
});

test('text boxes scale proportionally (half-size canvas = half geometry)', () => {
  for (const t of L.getTemplates()) {
    const full = L.getTextBox(t.id, 1280, 720).title;
    const half = L.getTextBox(t.id, 640, 360).title;
    assert.equal(half.width, full.width / 2);
    assert.equal(half.height, full.height / 2);
    assert.equal(half.fontSize, Math.round(full.fontSize / 2));
  }
});

test('before-after split is exactly at the middle, labels on opposite sides', () => {
  const extra = L.getTextBox('before-after').extra;
  assert.equal(extra.splitX, 640);
  assert.equal(extra.before.label, 'BEFORE');
  assert.equal(extra.after.label, 'AFTER');
  assert.ok(extra.before.x < extra.splitX);
  assert.ok(extra.after.x > extra.splitX);
});

test('big-number template has a giant number box above the title', () => {
  const layout = L.getTextBox('big-number');
  assert.ok(layout.extra.fontSize > layout.title.fontSize * 2);
  assert.ok(layout.extra.y + layout.extra.height <= layout.title.y + 40);
});

test('question template reserves room for a giant "?" on the right', () => {
  const layout = L.getTextBox('question');
  assert.equal(layout.extra.label, '?');
  assert.ok(layout.extra.x > 700);
  assert.ok(layout.title.width < 800); // title does not run under the "?"
});

test('wrapText wraps on word boundaries and never drops words', () => {
  const lines = L.wrapText('I Built a $100 vs $10,000 Gaming Setup', 300, 40, stubMeasure(40));
  assert.ok(lines.length >= 2);
  assert.equal(lines.join(' '), 'I Built a $100 vs $10,000 Gaming Setup');
  assert.ok(lines.every((ln) => stubMeasure(40)(ln) <= 300 || ln.split(' ').length === 1));
  assert.deepEqual(L.wrapText('', 300, 40, stubMeasure(40)), []);
  assert.deepEqual(L.wrapText('   ', 300, 40, stubMeasure(40)), []);
  // one very long word stays whole on its own line
  assert.deepEqual(L.wrapText('Supercalifragilistic', 50, 40, stubMeasure(40)), ['Supercalifragilistic']);
});

test('fitFontSize shrinks long titles to the line limit, keeps short ones large', () => {
  const big = L.fitFontSize('Short title', 800, 3, 112, 24, stubMeasureForSize);
  assert.equal(big, 112); // fits already, no shrinking
  const small = L.fitFontSize('I Built a $100 vs $10,000 Gaming Setup And Then I Did It All Again', 800, 2, 112, 24, stubMeasureForSize);
  assert.ok(small < 112 && small >= 24);
  // at the fitted size the stub really does fit in maxLines
  assert.ok(stubMeasureForSize('I Built a $100 vs $10,000 Gaming Setup And Then I Did It All Again', small).lines <= 2);
});

test('estimateTextWidth grows with text length and font size', () => {
  assert.ok(L.estimateTextWidth('hello', 40) > L.estimateTextWidth('hi', 40));
  assert.ok(L.estimateTextWidth('hello', 80) > L.estimateTextWidth('hello', 40));
});

test('bigNumberText pulls the money/number out of a title', () => {
  assert.equal(L.bigNumberText('I Built a $100 vs $10,000 Gaming Setup'), '$100');
  assert.equal(L.bigNumberText('30 Days Learning Piano'), '30');
  assert.equal(L.bigNumberText('How I Grew My Channel'), 'HOW');
  assert.equal(L.bigNumberText(''), '100%');
});

test('buildFilename slugifies titles into safe .png names', () => {
  assert.equal(L.buildFilename('I Built a $100 vs $10,000 Gaming Setup'), 'i-built-a-100-vs-10-000-gaming-setup.png');
  assert.equal(L.buildFilename('  Hello   World!  '), 'hello-world.png');
  assert.equal(L.buildFilename(''), 'youtube-thumbnail.png');
  assert.equal(L.buildFilename('!!!'), 'youtube-thumbnail.png');
  assert.equal(L.buildFilename('A'.repeat(200)), 'a'.repeat(50) + '.png');
  assert.match(L.buildFilename('Café & Tea — 2026'), /^[a-z0-9-]+\.png$/);
});

test('sanitizeTitle trims, collapses spaces and caps length', () => {
  assert.equal(L.sanitizeTitle('  hello   world  '), 'hello world');
  assert.equal(L.sanitizeTitle('x'.repeat(200)).length, 120);
});

test('dragOffset moves the text and clamps it on-canvas', () => {
  const box = L.getTextBox('shock').title; // x=76.8, y=115.2, w=1126.4, h=489.6
  assert.deepEqual(L.dragOffset({ x: 0, y: 0 }, 50, -20, box), { x: 50, y: -20 });
  // dragging far right/bottom is clamped, not lost off-canvas
  const clamped = L.dragOffset({ x: 0, y: 0 }, 5000, 5000, box);
  assert.ok(clamped.x <= 1280 - box.x - box.width + 1);
  assert.ok(clamped.y <= 720 - box.y - box.height + 1);
  // dragging far left/top is clamped the other way
  const clamped2 = L.dragOffset({ x: 0, y: 0 }, -5000, -5000, box);
  assert.ok(clamped2.x >= -box.x - 1 && clamped2.y >= -box.y - 1);
});

test('backgrounds are code-generated (solid or gradient), at least 4, no external images', () => {
  const bgs = L.getBackgrounds();
  assert.ok(bgs.length >= 4);
  for (const bg of bgs) {
    assert.ok(['solid', 'gradient'].includes(bg.type));
    assert.ok(bg.colors.length >= 1);
    assert.ok(bg.colors.every((c) => /^#[0-9a-f]{6}$/.test(c)), `${bg.id}: bad colour`);
  }
  assert.equal(L.getBackground('sunset').type, 'gradient');
  assert.equal(L.getBackground('unknown-id').id, 'midnight'); // safe fallback
});

test('clamp behaves', () => {
  assert.equal(L.clamp(5, 0, 10), 5);
  assert.equal(L.clamp(-5, 0, 10), 0);
  assert.equal(L.clamp(99, 0, 10), 10);
  assert.equal(L.clamp(NaN, 0, 10), 0);
});
