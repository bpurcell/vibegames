const $ = (selector) => document.querySelector(selector);
const stock = $('#stock');
const lengthInput = $('#length');
const narrowInput = $('#narrow');
const wideInput = $('#wide');
const paperInput = $('#paper');
const paperSizes = { letter: [8.5, 11], a4: [210 / 25.4, 297 / 25.4] };
const presets = {
  '2x4': [7, 1.5, 3.5],
  '2x6': [7, 1.5, 5.5],
  '4x4': [7, 3.5, 3.5],
  '2x2': [7, 1.5, 1.5],
  '1x4': [7, 0.75, 3.5],
};

// The line art is kept as paths so both on-screen diagrams and printable
// outlines use exactly the same cut shape.
const profiles = {
  side: {
    body: `M101 662 L83 662 L78 648 L84 562 L82 519 L68 483 Q58 459 65 431 Q71 401 98 378 L130 351 L150 322 L155 289 L147 276 L126 270 L98 268 L86 258 L91 249 L113 251 L100 237 L105 229 L125 243 L136 237 Q142 214 158 209 Q181 207 194 226 L197 236 L211 231 L218 212 L226 211 L226 236 L215 262 L200 282 L192 304 L195 326 L220 341 L264 356 Q292 375 301 403 L307 435 L301 469 L289 508 L285 638 L297 651 L290 662 L261 662 L253 651 L260 638 L257 539 L246 497 L229 476 L199 468 L180 487 L172 538 L171 638 L179 651 L172 662 L143 662 L135 651 L142 638 L142 530 L130 491 L115 477 L106 517 L105 562 L113 642 Z`,
    antlers: `M166 226 L149 211 L128 199 L108 184 L94 165 L83 146 L88 139 L103 155 L97 135 L104 130 L118 160 L130 166 L123 144 L130 140 L145 171 L159 177 L171 166 L178 148 L185 145 L189 152 L181 177 L196 172 L211 157 L220 157 L224 164 L208 184 L190 198 L178 216 Z`,
  },
  front: {
    body: `M180 231 L157 220 L143 222 L132 243 L146 260 Q134 282 114 294 L81 312 Q55 333 51 361 L51 445 Q54 469 70 485 L82 500 L84 639 L77 650 L84 663 L132 663 L139 651 L133 639 L134 512 L226 512 L227 639 L221 651 L228 663 L276 663 L283 650 L276 639 L279 500 L291 485 Q307 469 309 445 L309 361 Q305 333 279 312 L246 294 Q225 282 214 260 L228 243 L217 222 L203 220 Z`,
    antlers: `M179 231 L157 219 L134 209 L109 195 L86 179 L66 160 L50 139 L46 126 L53 120 L73 139 L65 117 L72 112 L91 143 L103 148 L96 122 L103 117 L122 152 L141 163 L159 179 L172 201 Z M181 231 L203 219 L226 209 L251 195 L274 179 L294 160 L310 139 L314 126 L307 120 L287 139 L295 117 L288 112 L269 143 L257 148 L264 122 L257 117 L238 152 L219 163 L201 179 L188 201 Z`,
  },
};

function fmt(value) {
  const rounded = Math.round(value * 1000) / 1000;
  if (Math.abs(rounded - Math.round(rounded)) < 0.0001) return `${Math.round(rounded)}`;
  return `${rounded}`;
}
function niceInches(value) {
  const close = [
    [0.75, '¾'], [1.25, '1¼'], [1.5, '1½'], [1.75, '1¾'], [2.5, '2½'],
    [3.5, '3½'], [5.5, '5½'], [7.25, '7¼'],
  ].find(([n]) => Math.abs(value - n) < 0.002);
  return close ? close[1] : fmt(value);
}
function inches(value) { return `${niceInches(value)} in`; }
function dims(width, height) { return `${niceInches(width)} × ${niceInches(height)} in`; }

function transformFor(kind) {
  return kind === 'front' ? 'translate(-58 0) scale(1.23 1)' : 'translate(-35 0) scale(.60 1)';
}
function frameWidth(kind) {
  return kind === 'front' ? 350 : 150;
}
function profilePaths(kind) { return [profiles[kind].antlers, profiles[kind].body]; }
function profileMarkup(kind, print = false) {
  const cls = print ? '' : ' class="profile-outline"';
  const attrs = print ? ' fill="none" stroke="#111" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"' : cls;
  return profilePaths(kind).map((d) => `<path${attrs} d="${d}" transform="${transformFor(kind)}"/>`).join('');
}
function profileSvg(kind, labels = false) {
  const t = transformFor(kind);
  const name = kind === 'side' ? 'side' : 'front';
  const fw = frameWidth(kind);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fw} 700" preserveAspectRatio="none" role="img" aria-label="Moose ${name} bandsaw profile">${profileMarkup(kind)}${labels ? `<path class="centerline" d="M${fw / 2} 16V684"/><path class="groundline" d="M4 678H${fw - 4}"/><path class="dimensionline" d="M4 24V678M1 24H7M1 678H7"/><text class="dimensiontext" x="3" y="364" transform="rotate(-90 3 364)">CUT LENGTH</text>` : ''}</svg>`;
}

function carvedSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 420" role="img" aria-label="Wooden moose carving shown in three-quarter view">
    <defs><linearGradient id="woodFront" x1=".1" y1="0" x2=".9" y2="1"><stop stop-color="#d5b78c"/><stop offset=".54" stop-color="#bd9669"/><stop offset="1" stop-color="#9b7951"/></linearGradient><linearGradient id="woodSide" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#9e7b53"/><stop offset="1" stop-color="#725a3e"/></linearGradient><filter id="softShadow" x="-.3" y="-.6" width="1.6" height="2.2"><feGaussianBlur stdDeviation="9"/></filter></defs>
    <ellipse cx="306" cy="352" rx="175" ry="22" fill="#75664e" opacity=".16" filter="url(#softShadow)"/>
    <path d="M115 356 Q304 340 481 357" fill="none" stroke="#d1cec2" stroke-width="1.2" stroke-dasharray="3 6"/>
    <g stroke="#735a3d" stroke-width="2" stroke-linejoin="round">
      <g transform="translate(15 7)" fill="url(#woodSide)">
        <path d="M214 268 Q227 266 238 275 L237 331 L231 354 L233 376 L219 376 L213 357 L210 316Z"/>
        <path d="M261 281 L277 278 L280 331 L276 354 L279 376 L265 376 L258 357 L255 319Z"/>
        <path d="M403 269 L419 270 L420 329 L414 351 L417 376 L402 376 L397 354 L394 314Z"/>
        <path d="M437 257 Q450 258 456 271 L452 330 L447 354 L450 376 L435 376 L430 355 L427 313Z"/>
        <path d="M182 206 Q183 171 210 150 L258 122 Q291 103 325 115 L357 132 Q383 141 414 165 Q447 190 454 221 L450 265 Q433 291 389 300 L278 301 Q229 294 195 270Z"/>
      </g>
      <g fill="url(#woodFront)">
        <path d="M203 267 Q217 265 228 274 L227 332 L222 354 L224 376 L209 376 L203 357 L200 315Z"/>
        <path d="M250 280 L267 278 L270 331 L266 354 L269 376 L254 376 L248 357 L245 318Z"/>
        <path d="M392 269 L407 270 L409 329 L403 351 L406 376 L391 376 L386 354 L383 314Z"/>
        <path d="M425 257 Q438 258 444 271 L441 330 L435 354 L438 376 L423 376 L418 355 L415 313Z"/>
        <path d="M171 202 Q177 164 207 145 L251 119 Q278 101 312 111 L349 130 Q382 146 406 174 Q431 201 433 231 L427 266 Q406 290 370 297 L266 299 Q216 291 185 269Z"/>
        <path d="M172 209 Q166 177 181 151 L211 111 Q224 94 247 102 L276 122 L291 156 L268 202 L235 247 L204 251Z"/>
        <path d="M232 127 Q230 103 247 81 Q267 63 289 72 L309 91 L318 116 L306 143 L273 151 L249 140Z"/>
        <path d="M303 106 Q330 96 350 108 L365 123 L352 141 L321 145 L305 130Z" fill="#a68158"/>
        <path d="M294 103 L275 91 L255 86 L234 76 L214 63 L199 48 L193 34 L199 29 L218 46 L211 28 L218 23 L235 51 L247 57 L239 35 L246 30 L263 61 L278 69 L296 87Z" fill="#a17e55"/>
        <path d="M304 103 L323 91 L343 86 L364 76 L384 63 L399 48 L405 34 L399 29 L380 46 L387 28 L380 23 L363 51 L351 57 L359 35 L352 30 L335 61 L320 69 L302 87Z" fill="#9b7850"/>
      </g>
      <path d="M199 180 Q217 149 250 125" fill="none" stroke="#e2cba5" stroke-width="3" opacity=".5"/>
      <path d="M302 242 Q346 232 389 243M296 250 Q344 241 385 252" fill="none" stroke="#866945" stroke-width="1.4" opacity=".5"/>
      <path d="M222 354 L226 353M254 355 L268 355M391 353 L406 353M424 354 L438 354" fill="none" stroke="#5a4731" stroke-width="3"/>
    </g>
    <circle cx="285" cy="102" r="3.2" fill="#262721"/><circle cx="286" cy="101" r=".9" fill="#fff"/>
    <path d="M351 121 Q365 120 369 127 Q365 135 352 135" fill="#70583d"/>
    <text x="300" y="405" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="8" letter-spacing="1.7" fill="#858479">SIDE CUT + FRONT CUT · ONE CARVED FORM</text>
  </svg>`;
}

let currentView = 'carved';
function values() {
  return { length: Number(lengthInput.value), narrow: Number(narrowInput.value), wide: Number(wideInput.value) };
}
function tileCount(w, h, paperW, paperH) {
  const availW = paperW - .8, availH = paperH - 1.5, overlap = .25;
  return Math.max(1, Math.ceil((w - overlap) / (availW - overlap))) * Math.max(1, Math.ceil((h - overlap) / (availH - overlap)));
}
function update() {
  const { length, narrow, wide } = values();
  $('#sideDims').textContent = dims(narrow, length);
  $('#frontDims').textContent = dims(wide, length);
  $('#sideSize').textContent = dims(narrow, length);
  $('#frontSize').textContent = dims(wide, length);
  $('#blankCaption').textContent = `${inches(length)} long · ${inches(wide)} wide · ${inches(narrow)} thick`;
  $('#sideDrawing').innerHTML = profileSvg('side', true);
  $('#frontDrawing').innerHTML = profileSvg('front', true);
  const [paperW, paperH] = paperSizes[paperInput.value];
  const nSide = tileCount(narrow, length, paperW, paperH);
  const nFront = tileCount(wide, length, paperW, paperH);
  $('#sideSheets').textContent = `${nSide} ${nSide === 1 ? 'sheet' : 'sheets'}`;
  $('#frontSheets').textContent = `${nFront} ${nFront === 1 ? 'sheet' : 'sheets'}`;
  drawPreview();
}
function drawPreview() {
  if (currentView === 'carved') {
    $('#previewStage').innerHTML = carvedSvg();
    $('#previewTitle').textContent = 'Moose, after the second cut';
  } else {
    const kind = currentView;
    $('#previewStage').innerHTML = profileSvg(kind, false).replace('<svg ', '<svg class="profile-preview" ');
    $('#previewTitle').textContent = kind === 'side' ? '1 · Side profile on the narrow face' : '2 · Front profile on the wide face';
  }
}
stock.addEventListener('change', () => {
  if (presets[stock.value]) [lengthInput.value, narrowInput.value, wideInput.value] = presets[stock.value];
  update();
});
for (const field of [lengthInput, narrowInput, wideInput]) field.addEventListener('input', () => { stock.value = 'custom'; update(); });
paperInput.addEventListener('change', update);
document.querySelectorAll('.view-button').forEach((button) => button.addEventListener('click', () => {
  currentView = button.dataset.view;
  document.querySelectorAll('.view-button').forEach((b) => { const active = b === button; b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active)); });
  drawPreview();
}));

function makePrintPages(which) {
  const [paperW, paperH] = paperSizes[paperInput.value];
  const availW = paperW - .8, availH = paperH - 1.5, overlap = .25;
  const { length, narrow, wide } = values();
  const list = [];
  for (const kind of which === 'both' ? ['side', 'front'] : [which]) {
    const realW = kind === 'side' ? narrow : wide;
    const cols = Math.max(1, Math.ceil((realW - overlap) / (availW - overlap)));
    const rows = Math.max(1, Math.ceil((length - overlap) / (availH - overlap)));
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
      const x = col * (availW - overlap), y = row * (availH - overlap);
      const tileW = Math.min(availW, realW - x), tileH = Math.min(availH, length - y);
      const fw = frameWidth(kind);
      const vbX = x * fw / realW, vbY = y * 700 / length;
      const vbW = tileW * fw / realW, vbH = tileH * 700 / length;
      const n = row * cols + col + 1, total = rows * cols;
      const name = kind === 'side' ? 'SIDE' : 'FRONT';
      const svg = `<svg class="sheet-svg" xmlns="http://www.w3.org/2000/svg" width="${tileW}in" height="${tileH}in" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" preserveAspectRatio="none">${profileMarkup(kind, true)}</svg>`;
      const marks = `<svg class="sheet-marks" width="${tileW}in" height="${tileH}in" viewBox="0 0 ${tileW * 72} ${tileH * 72}" aria-hidden="true"><path d="M0 0H12M0 0V12 M${tileW * 72} 0h-12m12 0v12M0 ${tileH * 72}h12m-12 0v-12m${tileW * 72} ${tileH * 72}h-12m12 0v-12"/><text x="5" y="16">${row + 1}-${col + 1}</text></svg>`;
      list.push(`<section class="sheet" style="--paper-width:${paperW}in;--paper-height:${paperH}in"><div class="sheet-title">MOOSE · PROFILE ${kind === 'side' ? '1 · SIDE' : '2 · FRONT'}</div><div class="sheet-meta">${dims(realW, length)} · sheet ${n} of ${total} · row ${row + 1}/${rows}, column ${col + 1}/${cols}</div>${svg}${marks}<div class="sheet-footer">Align matching sheet marks at the ¼ in overlap · cut at actual size</div><div class="calibration">1 IN<br>CHECK</div></section>`);
    }
  }
  $('#printPages').innerHTML = list.join('');
  let rule = $('#dynamicPrintRule');
  if (!rule) { rule = document.createElement('style'); rule.id = 'dynamicPrintRule'; document.head.append(rule); }
  rule.textContent = `@media print{@page{size:${paperW}in ${paperH}in;margin:0}}`;
}
function print(which) { makePrintPages(which); window.print(); }
$('#printBoth').addEventListener('click', () => print('both'));
$('#printSide').addEventListener('click', () => print('side'));
$('#printFront').addEventListener('click', () => print('front'));
$('#downloadSvg').addEventListener('click', () => {
  const { length, narrow, wide } = values();
  for (const [kind, realW] of [['side', narrow], ['front', wide]]) {
    const title = `Moose profile ${kind} · ${dims(realW, length)}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${realW}in" height="${length}in" viewBox="0 0 ${frameWidth(kind)} 700" preserveAspectRatio="none"><title>${title}</title>${profileMarkup(kind, true)}</svg>`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    link.download = `moose-${kind}-${fmt(realW)}x${fmt(length)}in.svg`;
    link.click();
    URL.revokeObjectURL(link.href);
  }
});

update();
