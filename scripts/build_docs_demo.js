#!/usr/bin/env node
'use strict';

// Builds 100% self-contained single-file interactive HTML Demo (no external CSS/JS needed)
// Security invariant: ONLY reads store.listDefaultAdvisors() — NEVER reads custom/private overlays!
const fs = require('fs');
const path = require('path');
const store = require('../lib/store');
const scorecard = require('../lib/scorecard');
const committee = require('../lib/committee_engine');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DOCS_DIR = path.join(ROOT, 'docs');
if (!fs.existsSync(DOCS_DIR)) fs.mkdirSync(DOCS_DIR, { recursive: true });

// Security invariant: NEVER read custom/private advisor overlays when building public static docs/index.html
const advisors = store.listDefaultAdvisors().map(a => ({ ...a, is_custom: false }));
const presets = {};
const scorecardsByPreset = {};
for (const p of store.listPresets()) {
  const st = store.loadPreset(p.id);
  presets[p.id] = st;
  scorecardsByPreset[p.id] = scorecard.computeScorecards(st, advisors, committee.WEIGHT_MATRICES);
}

const defaultPresetKey = presets.fomo_engineer ? 'fomo_engineer' : Object.keys(presets)[0];
const initialScorecards = defaultPresetKey
  ? scorecardsByPreset[defaultPresetKey]
  : scorecard.computeScorecards({}, advisors, committee.WEIGHT_MATRICES);

const bundle = {
  version: '2.0.0',
  built_at: new Date().toISOString(),
  advisors,
  presets,
  scorecards: initialScorecards,
  scorecardsByPreset,
  weightMatrices: committee.WEIGHT_MATRICES
};

const css = fs.readFileSync(path.join(PUBLIC_DIR, 'styles.css'), 'utf8');
const appJs = fs.readFileSync(path.join(PUBLIC_DIR, 'app.js'), 'utf8');
const svg = fs.readFileSync(path.join(PUBLIC_DIR, 'favicon.svg'), 'utf8');
const svgDataUri = 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64');
let html = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');

html = html.replace(/href="favicon\.svg"/g, () => `href="${svgDataUri}"`);
html = html.replace(/src="favicon\.svg"/g, () => `src="${svgDataUri}"`);
html = html.replace('<link rel="stylesheet" href="styles.css" />', () => `<style>\n${css}\n</style>`);
const safeBundleJson = JSON.stringify(bundle).replace(/<\/script/gi, '<\\/script');
const safeAppJs = appJs.replace(/<\/script/gi, '<\\/script');
html = html.replace(
  '<script src="app.js"></script>',
  () => `<script>window.SEAT_ZERO_STATIC_DEMO = true; window.SEAT_ZERO_DEMO_BUNDLE = ${safeBundleJson};</script>\n<script>\n${safeAppJs}\n</script>`
);

const docsOut = path.join(DOCS_DIR, 'index.html');
fs.writeFileSync(docsOut, html, 'utf8');
for (const old of ['demo_bundle.js', 'app.js', 'styles.css', 'favicon.svg']) {
  const p = path.join(DOCS_DIR, old);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

const outIdx = process.argv.indexOf('--out');
if (outIdx !== -1 && process.argv[outIdx + 1]) {
  const extraOut = path.resolve(ROOT, process.argv[outIdx + 1]);
  fs.mkdirSync(path.dirname(extraOut), { recursive: true });
  fs.writeFileSync(extraOut, html, 'utf8');
  console.log('Built single-file demo:', extraOut, '(' + fs.statSync(extraOut).size + ' bytes)');
}
console.log('Built GitHub Pages single-file demo:', docsOut, '(' + fs.statSync(docsOut).size + ' bytes)');
