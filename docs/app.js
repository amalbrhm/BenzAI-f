const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const fmt = n => n.toLocaleString('fr-FR');
const plural = (n, one, many) => `${fmt(n)} ${n > 1 ? many : one}`;
function el(name, attrs, parent, text) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

/* ---------- Données : une liste par (cycles, paires), produite par application.Demo57 ---------- */
const SEARCHES = [[2, 0], [2, 1], [3, 0], [3, 1], [4, 0], [4, 1], [4, 2], [5, 0], [5, 1], [5, 2], [6, 0], [6, 1], [6, 2], [6, 3], [7, 0], [7, 1]];
const cache = new Map();
function load(h, k) {
  const id = `h${h}_k${k}`;
  if (!cache.has(id)) {
    cache.set(id, fetch(`data/${id}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
      d.index = new Map(d.solutions.map((s, i) => [Chem.canonical(Chem.parse(s)), i]));
      return d;
    }));
  }
  return cache.get(id);
}

/* ---------- Dessin d'une molécule ---------- */
function drawMolecule(svg, cells) {
  svg.replaceChildren();
  const m = Chem.build(cells);
  const xs = m.pos.map(p => p[0]), ys = m.pos.map(p => p[1]), pad = .6;
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
  const w = Math.max(...xs) - x0 + pad, h = Math.max(...ys) - y0 + pad, side = Math.max(w, h * 1.1, 5);
  svg.setAttribute('viewBox', `${x0 - (side - w) / 2} ${y0 - (side / 1.1 - h) / 2} ${side} ${side / 1.1}`);
  for (const r of m.rings) el('polygon', { class: `ring s${r.size}`, points: r.ring.map(a => m.pos[a].map(v => v.toFixed(3)).join()).join(' ') }, svg);
  for (const [a, b] of m.bonds) {
    const [p, q] = [m.pos[a], m.pos[b]];
    el('line', { class: 'bond', x1: p[0], y1: p[1], x2: q[0], y2: q[1] }, svg);
    if (m.double && m.double[a] === b) { // second trait, du côté intérieur d'un cycle
      const ring = m.rings.find(r => r.ring.includes(a) && r.ring.includes(b)).ring;
      const cx = ring.reduce((s, i) => s + m.pos[i][0], 0) / ring.length, cy = ring.reduce((s, i) => s + m.pos[i][1], 0) / ring.length;
      const inner = v => [v[0] + (cx - v[0]) * .2, v[1] + (cy - v[1]) * .2], [u, v] = [inner(p), inner(q)];
      el('line', { class: 'bond', x1: u[0], y1: u[1], x2: v[0], y2: v[1] }, svg);
    }
  }
  return m;
}

/* ---------- Atelier ---------- */
const SCALE = 27, GRID = [];
for (let y = -4; y <= 4; y++) for (let x = -8; x <= 8; x++) {
  const [cx, cy] = Chem.center(`${x},${y}`);
  if (Math.abs(cx) <= 7.2 && Math.abs(cy) <= 6.1) GRID.push(`${x},${y}`);
}
let cells = new Map(), tool = 5;

function setCells(next) { cells = next; renderAll(); }

function centered(source) {
  const keys = [...source.keys()], pts = keys.map(k => k.split(',').map(Number));
  let best = null;
  for (let dx = -9; dx <= 9; dx++) for (let dy = -9; dy <= 9; dy++) {
    const moved = pts.map(([x, y]) => `${x + dx},${y + dy}`);
    if (!moved.every(k => GRID.includes(k))) continue;
    const c = moved.map(Chem.center), mid = i => (Math.min(...c.map(p => p[i])) + Math.max(...c.map(p => p[i]))) / 2;
    const score = Math.hypot(mid(0), mid(1));
    if (!best || score < best.score) best = { score, moved };
  }
  return new Map(best.moved.map((k, i) => [k, source.get(keys[i])]));
}

/* Les cases sont créées une fois pour garder le focus clavier. */
const nodes = new Map();
function buildGrid() {
  const svg = $('grid');
  for (const key of GRID) {
    const [cx, cy] = Chem.center(key).map((v, i) => v * SCALE + [220, 200][i]);
    const points = [0, 1, 2, 3, 4, 5].map(i => Chem.corner([0, 0], i).map((v, j) => ([cx, cy][j] + v * (SCALE - 1.5)).toFixed(1)).join()).join(' ');
    const shape = el('polygon', { points, class: 'cell empty', tabindex: 0, role: 'button' }, svg);
    const label = el('text', { x: cx, y: cy, class: 'cell-label' }, svg, '');
    const paint = () => {
      const next = new Map(cells);
      if (tool === 0 || next.get(key) === tool) next.delete(key); else next.set(key, tool);
      setCells(next);
    };
    shape.addEventListener('click', paint);
    shape.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); paint(); } });
    nodes.set(key, { shape, label });
  }
}

const NAMES = { 5: 'pentagone', 6: 'hexagone', 7: 'heptagone' };
let renderId = 0;
async function renderAll() {
  const id = ++renderId;
  const count = s => [...cells.values()].filter(v => v === s).length;
  const n5 = count(5), n7 = count(7), h = cells.size;
  const alone = Chem.unpaired(cells), blocked = Chem.blocked(cells);
  const connected = Chem.isConnected(cells), hole = h > 0 && Chem.hasHole(cells);

  for (const [key, { shape, label }] of nodes) {
    const s = cells.get(key);
    shape.setAttribute('class', `cell ${s ? 's' + s : 'empty'}${alone.includes(key) ? ' bad' : ''}`);
    shape.setAttribute('aria-label', s ? NAMES[s] : 'case vide');
    label.setAttribute('class', `cell-label s${s}`);
    label.textContent = s || '';
  }

  const rules = [
    [connected, 'La molécule est d\'un seul tenant'],
    [!hole, 'Elle n\'a pas de trou'],
    [n5 === n7, `Autant de pentagones (${n5}) que d'heptagones (${n7})`],
    [alone.length === 0, 'Chaque pentagone a son propre heptagone voisin'],
  ];
  const valid = h > 0 && rules.every(r => r[0]);
  $('checks').replaceChildren(...(h ? rules : []).map(([ok, text]) => {
    const li = document.createElement('li'); li.textContent = text; if (!ok) li.className = 'bad'; return li;
  }));
  $('verdict').textContent = !h ? 'Grille vide' : valid ? '✓ Contraintes respectées' : '✗ Contraintes non respectées';
  $('verdict').className = 'verdict ' + (!h ? '' : valid ? 'ok' : 'bad');

  // dessin
  $('formula').textContent = '';
  if (valid && !blocked.length) {
    const m = drawMolecule($('molecule'), cells);
    $('formula').innerHTML = `C<sub>${m.carbons}</sub>H<sub>${m.hydrogens}</sub>`;
    $('mol-note').textContent = (m.double ? 'Une répartition possible des doubles liaisons est dessinée.' : 'Pour ce dessin, les doubles liaisons ne peuvent pas être réparties sur tous les atomes : ce serait un radical.')
      + (n5 ? ' L\'atome déplacé peut parfois l\'être ailleurs ; un seul choix est montré.' : '');
  } else {
    $('molecule').replaceChildren();
    $('mol-note').textContent = !h ? 'Ajoutez des cycles sur la grille.' : !valid ? 'Le dessin apparaît dès que les contraintes sont respectées.'
      : 'Structure admise par le modèle, mais impossible à dessiner à plat : un pentagone ou un heptagone n\'a pas assez de côtés libres.';
  }

  // recherche dans les listes de Choco
  let text = '';
  if (valid) {
    if (SEARCHES.some(([a, b]) => a === h && b === n5)) {
      try {
        const data = await load(h, n5), rank = data.index.get(Chem.canonical(cells));
        text = rank === undefined ? 'Structure absente de la liste de Choco.' : `C'est la structure n° ${fmt(rank + 1)} sur ${fmt(data.solutions.length)} trouvées par Choco (${h} cycles, ${plural(n5, 'paire', 'paires')}).`;
      } catch { text = 'Liste de Choco non chargée.'; }
    } else text = h === 1 ? 'Le benzène, un seul cycle.' : `Pas de liste précalculée pour ${h} cycles et ${plural(n5, 'paire', 'paires')}.`;
  } else if (h) text = 'Une molécule qui ne respecte pas les contraintes n\'est jamais proposée par Choco.';
  if (id !== renderId) return;
  $('match').textContent = text;
  $('match').hidden = !text;
}

/* ---------- Galerie ---------- */
const PER_PAGE = 24;
let current = null, page = 0;
function renderGallery() {
  const total = current.solutions.length, pages = Math.ceil(total / PER_PAGE);
  $('gallery').replaceChildren(...current.solutions.slice(page * PER_PAGE, (page + 1) * PER_PAGE).map((text, i) => {
    const b = document.createElement('button'), rank = page * PER_PAGE + i, mol = Chem.parse(text);
    b.className = 'thumb'; b.setAttribute('aria-label', `Structure ${rank + 1}`); b.setAttribute('aria-pressed', 'false');
    const svg = el('svg', {}, b);
    if (Chem.blocked(mol).length) drawCells(svg, mol); else drawMolecule(svg, mol);
    b.addEventListener('click', () => {
      document.querySelectorAll('.thumb').forEach(t => t.setAttribute('aria-pressed', t === b));
      setCells(centered(mol));
    });
    return b;
  }));
  $('page').textContent = `Page ${page + 1} / ${fmt(pages)}`;
  $('prev').disabled = page === 0; $('next').disabled = page >= pages - 1;
}
/* Cases de la grille, pour les structures impossibles à dessiner à plat. */
function drawCells(svg, mol) {
  const cs = [...mol].map(([k, s]) => [Chem.center(k), s]), xs = cs.map(c => c[0][0]), ys = cs.map(c => c[0][1]);
  const x0 = Math.min(...xs) - 1.5, y0 = Math.min(...ys) - 1.5;
  svg.setAttribute('viewBox', `${x0} ${y0} ${Math.max(...xs) + 1.5 - x0} ${Math.max(...ys) + 1.5 - y0}`);
  for (const [c, s] of cs) el('polygon', { class: `ring s${s}`, points: [0, 1, 2, 3, 4, 5].map(i => Chem.corner(c, i).join()).join(' ') }, svg);
}
async function select(h, k, pickFirst) {
  $('recalc').textContent = ''; $('recalc').className = 'recalc';
  try { current = await load(h, k); } catch {
    $('count').textContent = 'Les données n\'ont pas pu être chargées. En local, ouvrez la page avec un serveur : python -m http.server -d docs 8000';
    return;
  }
  page = 0;
  $('count').textContent = `${plural(current.solutions.length, 'structure trouvée', 'structures trouvées')} par Choco en ${(current.ms / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s`;
  renderGallery();
  if (pickFirst) $('gallery').firstChild.click();
}
function fillPairs() {
  const h = +$('sel-h').value, keep = $('sel-k').value;
  const ks = SEARCHES.filter(s => s[0] === h).map(s => s[1]);
  $('sel-k').replaceChildren(...ks.map(k => new Option(k ? plural(k, 'paire', 'paires') : 'aucune (hexagones seuls)', k)));
  $('sel-k').value = ks.includes(+keep) && keep !== '' ? keep : 1;
}

function initLab() {
  buildGrid();
  $('sel-h').replaceChildren(...[2, 3, 4, 5, 6, 7].map(h => new Option(`${h} cycles`, h)));
  $('sel-h').value = 4; fillPairs();
  const go = () => select(+$('sel-h').value, +$('sel-k').value, true);
  $('sel-h').addEventListener('change', () => { fillPairs(); go(); });
  $('sel-k').addEventListener('change', go);
  $('prev').addEventListener('click', () => { page--; renderGallery(); });
  $('next').addEventListener('click', () => { page++; renderGallery(); });
  $('btn-clear').addEventListener('click', () => setCells(new Map()));
  $('tools').addEventListener('click', e => {
    const b = e.target.closest('.tool'); if (!b) return;
    tool = +b.dataset.tool;
    document.querySelectorAll('.tool').forEach(t => t.setAttribute('aria-pressed', t === b));
  });
  $('btn-recalc').addEventListener('click', () => {
    const { h, k } = current, data = current, out = $('recalc');
    $('btn-recalc').disabled = true; out.className = 'recalc'; out.textContent = 'Énumération en cours…';
    setTimeout(() => {
      const start = performance.now(), found = Chem.enumerate(h, k), time = (performance.now() - start) / 1000;
      const same = found.size === data.solutions.length && [...found].every(s => data.index.has(s));
      out.className = 'recalc' + (same ? ' ok' : '');
      out.textContent = `${same ? '✓' : '✗'} ${plural(found.size, 'structure énumérée', 'structures énumérées')} ici en ${time.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} s, sans solveur : ${same ? 'exactement la même liste que Choco' : 'liste différente de celle de Choco'}.`;
      $('btn-recalc').disabled = false;
    }, 40);
  });
  go();
}

/* ---------- Résultats ---------- */
async function initResults() {
  const all = await Promise.all(SEARCHES.map(([h, k]) => load(h, k)));
  const rows = [2, 3, 4, 5, 6].map(h => ({
    h, benz: all.find(d => d.h === h && !d.k).solutions.length,
    pair: all.filter(d => d.h === h && d.k).reduce((s, d) => s + d.solutions.length, 0),
  }));
  const max = Math.max(...rows.map(r => r.pair));
  $('chart').innerHTML = rows.map(r => `<div class="chart-row"><span>${r.h} cycles</span><div>${
    [['#7c8cff', r.benz, 'hexagones seuls'], ['#d98a1f', r.pair, 'avec paires 5/7']].map(([c, n, t]) =>
      `<div class="bar-line" title="${r.h} cycles, ${t} : ${fmt(n)}"><i style="width:${n / max * 82}%;background:${c}"></i>${fmt(n)}</div>`).join('')}</div></div>`).join('');
  $('table').tBodies[0].innerHTML = all.map(d => {
    const flat = d.solutions.filter(s => !Chem.blocked(Chem.parse(s)).length).length;
    return `<tr><td>${d.h}</td><td>${d.k}</td><td>${fmt(d.solutions.length)}</td><td>${fmt(flat)}</td><td>${(d.ms / 1000).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s</td><td class="ok">✓</td></tr>`;
  }).join('');
}

/* ---------- Fond animé : un réseau d'hexagones où s'allument des paires 5/7 ---------- */
function initLattice() {
  const canvas = $('lattice'), ctx = canvas.getContext('2d'), R = 46;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let hexes = [], pairs = [], visible = true;
  const resize = () => {
    canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; hexes = [];
    for (let y = -1; y * R * 1.5 < canvas.height + R; y++) for (let x = -1; x * R * Math.sqrt(3) < canvas.width + R; x++)
      hexes.push([(x + (y & 1) / 2) * R * Math.sqrt(3), y * R * 1.5]);
    pairs = []; for (let i = 0; i < 7; i++) pairs.push(newPair(i * .9));
    draw(0);
  };
  const newPair = start => {
    const near = h => pairs.some(p => Math.hypot(p.a[0] - h[0], p.a[1] - h[1]) < R * 5);
    const free = hexes.filter(h => h[0] > canvas.width * .55 && !near(h));
    const right = free.length ? free : hexes, a = right[Math.floor(Math.random() * right.length)];
    return { a, b: [a[0] + R * Math.sqrt(3), a[1]], start };
  };
  const path = ([x, y], r) => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const p = Chem.corner([0, 0], i); ctx.lineTo(x + p[0] * r, y + p[1] * r); } ctx.closePath(); };
  const draw = t => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const h of hexes) {
      const fade = Math.max(0, (h[0] / canvas.width - .45) * 1.6);
      if (!fade) continue;
      ctx.strokeStyle = `rgba(124,140,255,${Math.min(.32, fade * .32)})`; path(h, R - 2); ctx.stroke();
    }
    pairs.forEach((p, i) => {
      const age = still ? 2.5 : t - p.start;
      if (age > 6) { pairs[i] = newPair(t); return; }
      if (age < 0) return;
      const alpha = Math.sin(Math.PI * Math.min(1, age / 6)) * .55;
      ctx.fillStyle = `rgba(56,209,197,${alpha})`; path(p.a, R - 3); ctx.fill();
      ctx.fillStyle = `rgba(255,181,71,${alpha})`; path(p.b, R - 3); ctx.fill();
    });
  };
  addEventListener('resize', resize); resize();
  if (still) return;
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(canvas);
  const loop = ms => { if (visible) draw(ms / 1000); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

initLattice();
drawMolecule($('duo-a'), Chem.parse('0,0:6 1,0:6'));
drawMolecule($('duo-b'), Chem.parse('0,0:5 1,0:7'));
initLab();
initResults().catch(() => { $('chart').textContent = 'Données non chargées.'; });
