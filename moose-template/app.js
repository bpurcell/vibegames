const $ = (selector) => document.querySelector(selector);
const controls = { stock: $('#stock'), height: $('#height'), width: $('#width'), depth: $('#depth'), paper: $('#paper') };
const dimensions = { letter: [8.5, 11], a4: [210 / 25.4, 297 / 25.4] };
const presets = {
  '2x4': [8, 3.5, 1.5],
  '2x6': [10, 5.5, 1.5],
  '2x8': [12, 7.25, 1.5],
  '4x4': [8, 3.5, 3.5],
  '1x4': [8, 3.5, 0.75],
};
const profiles = {
  front: `M137 214 L116 199 L102 183 L83 177 L63 165 L48 149 L43 138 L48 134 L62 147 L56 129 L61 125 L75 147 L84 157 L91 151 L82 134 L84 128 L91 130 L102 153 L116 164 L133 176 L145 163 L161 150 L173 132 L179 128 L184 132 L175 154 L187 145 L196 126 L203 123 L207 129 L197 153 L212 144 L224 126 L231 125 L232 132 L220 154 L203 170 L185 180 L171 198 L154 213 L155 225 Q173 232 182 247 Q208 259 235 270 Q252 281 259 303 L258 348 Q255 363 244 374 L234 380 L234 438 L241 455 L238 465 L220 465 L216 459 L220 447 L217 388 L205 389 L201 458 L204 473 L200 484 L181 484 L177 478 L181 465 L180 390 L153 392 L151 457 L155 474 L151 484 L132 484 L128 478 L132 464 L131 389 L113 387 L111 446 L116 461 L112 473 L94 473 L90 467 L94 454 L94 382 L81 375 Q67 365 64 347 L64 307 Q68 280 89 270 L119 250 Q127 235 137 225 Z`,
  side: `M88 281 Q78 270 78 253 L80 220 Q82 204 97 193 L130 173 L157 147 Q167 132 175 113 L181 84 L176 64 L182 54 L191 59 L197 75 L198 97 L213 91 L224 72 L233 69 L237 76 L231 96 L218 111 L220 127 L237 119 L245 102 L253 99 L257 107 L250 129 L237 145 L222 154 L209 171 Q226 183 232 201 L239 237 L233 268 L227 289 L220 364 L227 449 L236 468 L231 482 L208 482 L201 476 L205 465 L202 381 L195 316 L180 316 L175 390 L180 458 L188 473 L183 485 L161 485 L154 479 L158 467 L153 396 L155 315 L136 318 L128 387 L132 461 L139 476 L134 487 L112 487 L105 481 L109 469 L105 391 L108 318 L96 310 Z M94 232 Q132 205 181 203 Q207 204 219 222 L225 258 Q215 278 194 284 L121 286 Q96 279 89 261 Z M106 234 Q100 221 90 213 L70 210 L64 203 L70 197 L96 198 L111 210 Z M72 211 L52 211 L44 205 L51 199 L70 199 Z M155 181 L170 161 L184 155 L191 164 L178 186 Z`,
};
const profileTitles = { front: 'Front profile', side: 'Side profile' };

function number(value) { return Number(value); }
function inch(value) { return `${Number(value.toFixed(2))} in`; }
function profileSvg(kind, labels = false) {
  const path = profiles[kind];
  const transform = kind === 'front' ? 'translate(-84 -184) scale(1.94 1.5)' : 'translate(-28 -67) scale(1.09 1.247)';
  const eye = kind === 'side' ? '<circle class="eye" cx="91" cy="204" r="2.6"/>' : '<circle class="eye" cx="128" cy="174" r="2.2"/><circle class="eye" cx="164" cy="174" r="2.2"/>';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 540" preserveAspectRatio="none" role="img" aria-label="Moose ${kind} profile silhouette"><g transform="${transform}"><path class="silhouette" d="${path}"/>${eye}</g>${labels ? '<path class="ground" d="M30 510H390"/><path class="dimension" d="M24 18V510M20 18H29M20 510H29"/><text class="dim-text" x="9" y="270" transform="rotate(-90 9 270)">HEIGHT</text>' : ''}</svg>`;
}
function modelSvg(view = 'three', height = 8, width = 3.5, depth = 1.5) {
  if (view === 'front' || view === 'side') return profileSvg(view, false).replace('<svg ', '<svg class="preview-profile" ');
  const sy = Math.max(.65, Math.min(1.45, height / 8));
  const sx = Math.max(.75, Math.min(1.35, Math.sqrt((width * depth) / (3.5 * 1.5))));
  return `<svg viewBox="0 0 600 430" role="img" aria-label="Three-dimensional carved moose preview" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="wood" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#b99368"/><stop offset=".5" stop-color="#d3b58a"/><stop offset="1" stop-color="#96744e"/></linearGradient><linearGradient id="woodDark" x1="0" x2=".8" y1="0" y2="1"><stop stop-color="#9c7a53"/><stop offset="1" stop-color="#6f573b"/></linearGradient><filter id="shadow" x="-.3" y="-.5" width="1.7" height="2"><feGaussianBlur stdDeviation="8"/></filter></defs>
    <ellipse cx="303" cy="365" rx="178" ry="22" fill="#77684e" opacity=".13" filter="url(#shadow)"/>
    <path d="M134 364 Q300 345 473 367" fill="none" stroke="#d8d3c6" stroke-width="1" stroke-dasharray="3 6"/>
    <g transform="translate(300 375) scale(${sx} ${sy}) translate(-300 -375)">
      <!-- carved legs -->
      <path d="M204 270 Q216 268 226 276 L228 345 L224 362 L224 383 L212 383 L208 363 L207 319 L199 304Z" fill="url(#woodDark)" stroke="#775e40" stroke-width="2"/>
      <path d="M252 279 L269 279 L270 344 L266 364 L268 383 L255 383 L250 364 L247 319Z" fill="url(#wood)" stroke="#866b49" stroke-width="2"/>
      <path d="M393 270 L410 271 L415 341 L410 363 L412 383 L399 383 L393 364 L390 314Z" fill="url(#woodDark)" stroke="#775e40" stroke-width="2"/>
      <path d="M427 260 Q444 259 452 272 L449 340 L444 362 L446 383 L433 383 L428 363 L424 315Z" fill="url(#wood)" stroke="#866b49" stroke-width="2"/>
      <!-- shoulder, body and rump -->
      <path d="M173 201 Q182 160 223 146 L336 142 Q383 151 421 179 Q449 202 451 244 L439 279 Q405 300 347 299 L225 292 Q184 277 170 247Z" fill="url(#wood)" stroke="#876b48" stroke-width="2.5"/>
      <path d="M184 198 Q198 161 231 151 L247 153 Q229 203 233 290 Q191 280 175 245Z" fill="#e0c397" opacity=".45"/>
      <path d="M428 195 Q450 195 464 214 L460 247 L445 260 L433 249Z" fill="url(#woodDark)" stroke="#775e40" stroke-width="2"/>
      <!-- rising neck -->
      <path d="M182 204 Q176 177 190 151 L228 109 Q245 91 276 104 L299 125 L281 176 L245 234 L209 242Z" fill="url(#wood)" stroke="#866b49" stroke-width="2.5"/>
      <path d="M202 177 Q215 136 247 112 L260 118 Q245 154 233 211 L210 230Z" fill="#e3c99f" opacity=".38"/>
      <!-- broad muzzle and face -->
      <path d="M252 105 Q254 82 275 67 Q299 55 322 68 L343 88 L354 116 L338 142 L299 149 L278 134Z" fill="url(#wood)" stroke="#806444" stroke-width="2.5"/>
      <path d="M325 103 Q352 94 372 103 L382 117 L370 136 L338 140 L323 126Z" fill="url(#woodDark)" stroke="#755b3d" stroke-width="2"/>
      <path d="M371 111 Q388 111 393 119 Q391 130 373 133 L363 126Z" fill="#806448"/>
      <circle cx="306" cy="91" r="3.4" fill="#292b26"/><circle cx="307" cy="90" r="1" fill="#fff" opacity=".8"/>
      <path d="M279 76 L264 54 L272 48 L293 64M324 77 L341 58 L348 62 L339 91" fill="#8a6a46" stroke="#72583a" stroke-width="2"/>
      <!-- palmated antlers -->
      <path d="M291 72 Q270 46 254 35 L241 17 L247 13 L265 30 L273 10 L279 11 L278 36 L295 51 Q312 32 326 15 L333 17 L321 40 L349 30 L353 36 L324 54 L310 75Z" fill="url(#woodDark)" stroke="#705536" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M265 34 L248 23M277 35 L279 17M324 41 L333 23M330 47 L347 36" fill="none" stroke="#d9bd8e" stroke-width="2" opacity=".6"/>
      <!-- hand-cut grain hints -->
      <path d="M262 251 Q320 237 382 251M258 259 Q319 247 380 260" fill="none" stroke="#8d704d" stroke-width="1" opacity=".34"/>
      <path d="M217 363 L225 362M255 365 L267 365M399 364 L411 364M432 364 L445 364" stroke="#5f4a34" stroke-width="3"/>
    </g>
    <text x="300" y="410" text-anchor="middle" font-family="DM Sans, sans-serif" font-size="9" letter-spacing="2" fill="#8a897e">CARVED FROM A SINGLE BLANK</text>
  </svg>`;
}
function updateReadouts() {
  const h = number(controls.height.value), w = number(controls.width.value), d = number(controls.depth.value);
  $('#dimensionsReadout').textContent = `${inch(h)} tall · ${inch(w)} wide · ${inch(d)} deep`;
  $('#frontSize').textContent = `${inch(w)} × ${inch(h)}`;
  $('#sideSize').textContent = `${inch(d)} × ${inch(h)}`;
  $('#frontDrawing').innerHTML = profileSvg('front', true);
  $('#sideDrawing').innerHTML = profileSvg('side', true);
  const paper = dimensions[controls.paper.value];
  const tileW = paper[0] - .8, tileH = paper[1] - 1.55;
  const frontCount = tileCount(w, h, tileW, tileH), sideCount = tileCount(d, h, tileW, tileH);
  $('#frontPages').textContent = `${frontCount} ${frontCount === 1 ? 'sheet' : 'sheets'}`;
  $('#sidePages').textContent = `${sideCount} ${sideCount === 1 ? 'sheet' : 'sheets'}`;
}
function tileCount(w, h, maxW, maxH) {
  const across = Math.max(1, Math.ceil((w - .25) / (maxW - .25)));
  const down = Math.max(1, Math.ceil((h - .25) / (maxH - .25)));
  return across * down;
}
let currentView = 'three';
function render() {
  const h = number(controls.height.value), w = number(controls.width.value), d = number(controls.depth.value);
  $('#artboard').innerHTML = modelSvg(currentView, h, w, d);
  $('#previewTitle').textContent = currentView === 'three' ? 'A moose, in the round' : profileTitles[currentView];
  updateReadouts();
}
controls.stock.addEventListener('change', () => {
  if (presets[controls.stock.value]) [controls.height.value, controls.width.value, controls.depth.value] = presets[controls.stock.value];
  render();
});
for (const input of [controls.height, controls.width, controls.depth]) input.addEventListener('input', () => { controls.stock.value = 'custom'; render(); });
controls.paper.addEventListener('change', updateReadouts);
document.querySelectorAll('.view-btn').forEach((button) => button.addEventListener('click', () => {
  currentView = button.dataset.view;
  document.querySelectorAll('.view-btn').forEach((other) => { const active = other === button; other.classList.toggle('active', active); other.setAttribute('aria-pressed', String(active)); });
  render();
}));

function buildPrintPages(which) {
  const [paperW, paperH] = dimensions[controls.paper.value];
  const maxW = paperW - .8, maxH = paperH - 1.55, overlap = .25;
  const h = number(controls.height.value), w = number(controls.width.value), d = number(controls.depth.value);
  const all = [];
  for (const kind of (which === 'both' ? ['front', 'side'] : [which])) {
    const realW = kind === 'front' ? w : d;
    const cols = Math.max(1, Math.ceil((realW - overlap) / (maxW - overlap)));
    const rows = Math.max(1, Math.ceil((h - overlap) / (maxH - overlap)));
    for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
      const x = col * (maxW - overlap), y = row * (maxH - overlap);
      const tileWidth = Math.min(maxW, realW - x), tileHeight = Math.min(maxH, h - y);
      const vx = x * 420 / realW, vy = y * 540 / h, vw = tileWidth * 420 / realW, vh = tileHeight * 540 / h;
      const path = profiles[kind];
      const transform = kind === 'front' ? 'translate(-84 -184) scale(1.94 1.5)' : 'translate(-28 -67) scale(1.09 1.247)';
      const eye = kind === 'side' ? '<circle cx="91" cy="204" r="2.6" fill="#111"/>' : '<circle cx="128" cy="174" r="2.2" fill="#111"/><circle cx="164" cy="174" r="2.2" fill="#111"/>';
      const index = `${row + 1}-${col + 1}`;
      const svg = `<svg class="sheet-svg" xmlns="http://www.w3.org/2000/svg" width="${tileWidth}in" height="${tileHeight}in" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="none"><g transform="${transform}"><path fill="none" stroke="#111" stroke-width="1.4" stroke-linejoin="round" d="${path}"/>${eye}</g></svg>`;
      const marks = `<svg class="tile-reg" width="${tileWidth}in" height="${tileHeight}in" viewBox="0 0 ${tileWidth * 72} ${tileHeight * 72}" aria-hidden="true"><path d="M0 0H12M0 0V12 M${tileWidth * 72} 0h-12m12 0v12M0 ${tileHeight * 72}h12m-12 0v-12m${tileWidth * 72} ${tileHeight * 72}h-12m12 0v-12" fill="none" stroke="#777" stroke-width=".5"/><text x="5" y="15">${index}</text></svg>`;
      all.push(`<section class="sheet" style="--paper-width:${paperW}in;--paper-height:${paperH}in"><div class="sheet-title">MOOSE · ${kind.toUpperCase()} PROFILE</div><div class="sheet-meta">${inch(realW)} wide × ${inch(h)} tall · sheet ${row * cols + col + 1} of ${rows * cols} · row ${row + 1}/${rows}, column ${col + 1}/${cols}</div>${svg}${marks}<div class="sheet-footer">Align matching cross marks at the ¼ in overlap · print at actual size</div><div class="cal-square">1 IN<br>CALIBRATION</div></section>`);
    }
  }
  $('#printPages').innerHTML = all.join('');
  let style = document.querySelector('#dynamicPrintRule');
  if (!style) { style = document.createElement('style'); style.id = 'dynamicPrintRule'; document.head.append(style); }
  style.textContent = `@media print{@page{size:${paperW}in ${paperH}in;margin:0}}`;
}
function print(which) { buildPrintPages(which); window.print(); }
$('#printBoth').addEventListener('click', () => print('both'));
$('#printFront').addEventListener('click', () => print('front'));
$('#printSide').addEventListener('click', () => print('side'));
$('#downloadSvg').addEventListener('click', () => {
  const h = number(controls.height.value), w = number(controls.width.value), d = number(controls.depth.value);
  for (const [kind, realW] of [['front', w], ['side', d]]) {
    const transform = kind === 'front' ? 'translate(-84 -184) scale(1.94 1.5)' : 'translate(-28 -67) scale(1.09 1.247)';
    const data = `<svg xmlns="http://www.w3.org/2000/svg" width="${realW}in" height="${h}in" viewBox="0 0 420 540" preserveAspectRatio="none"><title>Moose ${kind} bandsaw carving profile · ${inch(realW)} × ${inch(h)}</title><g transform="${transform}"><path d="${profiles[kind]}" fill="none" stroke="#111" stroke-width="1.4" stroke-linejoin="round"/></g></svg>`;
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([data], { type: 'image/svg+xml' })); link.download = `moose-${kind}-${realW}x${h}in.svg`; link.click(); URL.revokeObjectURL(link.href);
  }
});
render();
