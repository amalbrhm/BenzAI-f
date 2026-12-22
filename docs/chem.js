/* Modèle partagé de la page : grille hexagonale, contraintes 5/7, énumération et dessin des molécules.
   Une molécule est une Map "x,y" -> taille du cycle (5, 6 ou 7). */
const Chem = (() => {
  const NEIGHBORS = [[0, -1], [1, 0], [1, 1], [0, 1], [-1, 0], [-1, -1]];
  const xy = key => key.split(',').map(Number);
  const around = key => { const [x, y] = xy(key); return NEIGHBORS.map(([dx, dy]) => `${x + dx},${y + dy}`); };
  const center = key => { const [x, y] = xy(key); return [Math.sqrt(3) * (x - y / 2), 1.5 * y]; };
  const corner = ([cx, cy], i) => { const a = (-90 + 60 * i) * Math.PI / 180; return [cx + Math.cos(a), cy + Math.sin(a)]; };

  const parse = text => new Map(text.split(' ').map(c => { const [k, s] = c.split(':'); return [k, +s]; }));

  /** Plus petite écriture parmi les 12 symétries. */
  function canonical(cells) {
    let best = null;
    for (const mirror of [false, true]) {
      let image = [...cells].map(([k, s]) => { const [x, y] = xy(k); return mirror ? [y, x, s] : [x, y, s]; });
      for (let turn = 0; turn < 6; turn++) {
        image = image.map(([x, y, s]) => [x - y, x, s]);
        const mx = Math.min(...image.map(c => c[0])), my = Math.min(...image.map(c => c[1]));
        const key = image.map(([x, y, s]) => [x - mx, y - my, s])
          .sort((a, b) => a[1] - b[1] || a[0] - b[0]).map(c => `${c[0]},${c[1]}:${c[2]}`).join(' ');
        if (best === null || key < best) best = key;
      }
    }
    return best;
  }

  function flood(start, inside) {
    const seen = new Set([start]), stack = [start];
    while (stack.length) for (const n of around(stack.pop())) if (inside(n) && !seen.has(n)) { seen.add(n); stack.push(n); }
    return seen;
  }
  const isConnected = cells => cells.size === 0 || flood(cells.keys().next().value, n => cells.has(n)).size === cells.size;
  function hasHole(cells) {
    const pts = [...cells.keys()].map(xy), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, y0 = Math.min(...ys) - 1, y1 = Math.max(...ys) + 1;
    const free = n => { const [x, y] = xy(n); return x >= x0 && x <= x1 && y >= y0 && y <= y1 && !cells.has(n); };
    return flood(`${x0},${y0}`, free).size !== (x1 - x0 + 1) * (y1 - y0 + 1) - cells.size;
  }

  /** Associe chaque pentagone à un heptagone voisin différent. Renvoie les cycles restés seuls. */
  function unpaired(cells) {
    const owner = new Map();
    const tryPair = (p, seen) => {
      for (const n of around(p)) {
        if (cells.get(n) !== 7 || seen.has(n)) continue;
        seen.add(n);
        if (!owner.has(n) || tryPair(owner.get(n), seen)) { owner.set(n, p); return true; }
      }
      return false;
    };
    const alone = [];
    for (const [k, s] of cells) if (s === 5 && !tryPair(k, new Set())) alone.push(k);
    for (const [k, s] of cells) if (s === 7 && !owner.has(k)) alone.push(k);
    return alone;
  }

  const freeSides = (cells, key) => around(key).map(n => !cells.has(n));
  /** Cycles qu'on ne peut pas dessiner à plat sans changer leurs voisins. */
  function blocked(cells) {
    return [...cells].filter(([k, s]) => {
      const f = freeSides(cells, k);
      return s === 5 ? !f.some((v, i) => v && f[(i + 1) % 6]) : s === 7 ? !f.some(Boolean) : false;
    }).map(c => c[0]);
  }

  function shapes(size) {
    let level = new Set(['0,0:6']);
    for (let i = 1; i < size; i++) {
      const next = new Set();
      for (const text of level) {
        const cells = parse(text);
        for (const k of cells.keys()) for (const n of around(k)) if (!cells.has(n)) next.add(canonical(new Map(cells).set(n, 6)));
      }
      level = next;
    }
    return [...level].map(parse).filter(c => !hasHole(c));
  }
  /** Énumération directe, sans solveur : toutes les structures de h cycles et k paires. */
  function enumerate(h, k) {
    const found = new Set();
    for (const shape of shapes(h)) {
      const edges = [];
      for (const a of shape.keys()) for (const b of around(a)) if (shape.has(b) && a < b) edges.push([a, b]);
      const place = (cells, left, from) => {
        if (!left) { found.add(canonical(cells)); return; }
        for (let i = from; i < edges.length; i++) {
          const [u, v] = edges[i];
          if (cells.get(u) !== 6 || cells.get(v) !== 6) continue;
          place(new Map(cells).set(u, 5).set(v, 7), left - 1, i + 1);
          place(new Map(cells).set(u, 7).set(v, 5), left - 1, i + 1);
        }
      };
      place(shape, k, 0);
    }
    return found;
  }

  /** Atomes, liaisons et cycles. On part des hexagones, puis on retire un atome libre à chaque
      pentagone et on en ajoute un sur un côté libre de chaque heptagone. */
  function build(cells) {
    const atoms = [], index = new Map(), rings = [];
    const atomAt = p => {
      const id = `${Math.round(p[0] * 100)}_${Math.round(p[1] * 100)}`;
      if (!index.has(id)) { index.set(id, atoms.length); atoms.push(p); }
      return index.get(id);
    };
    for (const [key, size] of cells) {
      const c = center(key), f = freeSides(cells, key);
      const ring = [0, 1, 2, 3, 4, 5].map(i => atomAt(corner(c, i)));
      if (size !== 6) {
        // côté libre au milieu du plus long bord libre
        let side = -1, longest = 0;
        for (let i = 0; i < 6; i++) {
          let len = 0;
          while (len < 6 && f[(i + len) % 6]) len++;
          if (len > longest) { longest = len; side = (i + Math.floor((len - 1) / 2)) % 6; }
        }
        if (size === 5) ring.splice((side + 1) % 6, 1);
        else {
          const a = corner(c, side), b = corner(c, side + 1);
          atoms.push([(a[0] + b[0]) / 2 * 1.1 - c[0] * .1, (a[1] + b[1]) / 2 * 1.1 - c[1] * .1]);
          ring.splice(side + 1, 0, atoms.length - 1);
        }
      }
      rings.push({ size, ring });
    }
    // seuls les atomes encore présents dans un cycle sont gardés
    const used = [...new Set(rings.flatMap(r => r.ring))], rename = new Map(used.map((a, i) => [a, i]));
    const pos = used.map(a => atoms[a].slice());
    const bonds = new Map();
    for (const r of rings) {
      r.ring = r.ring.map(a => rename.get(a));
      r.ring.forEach((a, i) => { const b = r.ring[(i + 1) % r.ring.length]; bonds.set(a < b ? `${a}-${b}` : `${b}-${a}`, a < b ? [a, b] : [b, a]); });
    }
    relax(pos, rings);
    const list = [...bonds.values()], degree = pos.map(() => 0);
    list.forEach(([a, b]) => { degree[a]++; degree[b]++; });
    return { pos, rings, bonds: list, carbons: pos.length, hydrogens: degree.filter(d => d === 2).length, double: kekule(pos.length, list) };
  }

  /** Rapproche chaque cycle d'un polygone régulier de côté 1. */
  function relax(pos, rings) {
    for (let step = 0; step < 250; step++) {
      const sum = pos.map(() => [0, 0, 0]);
      for (const { ring } of rings) {
        const n = ring.length, radius = .5 / Math.sin(Math.PI / n);
        let cx = 0, cy = 0, re = 0, im = 0;
        for (const a of ring) { cx += pos[a][0] / n; cy += pos[a][1] / n; }
        ring.forEach((a, i) => {
          const t = 2 * Math.PI * i / n, x = pos[a][0] - cx, y = pos[a][1] - cy;
          re += x * Math.cos(t) + y * Math.sin(t); im += y * Math.cos(t) - x * Math.sin(t);
        });
        const turn = Math.atan2(im, re);
        ring.forEach((a, i) => {
          const t = 2 * Math.PI * i / n + turn;
          sum[a][0] += cx + radius * Math.cos(t); sum[a][1] += cy + radius * Math.sin(t); sum[a][2]++;
        });
      }
      pos.forEach((p, a) => { p[0] = sum[a][0] / sum[a][2]; p[1] = sum[a][1] / sum[a][2]; });
    }
  }

  /** Place les doubles liaisons (couplage parfait), ou renvoie null s'il n'y en a pas. */
  function kekule(n, bonds) {
    if (n % 2) return null;
    const next = Array.from({ length: n }, () => []);
    bonds.forEach(([a, b]) => { next[a].push(b); next[b].push(a); });
    const mate = Array(n).fill(-1);
    const solve = () => {
      let pick = -1, options = null;
      for (let a = 0; a < n; a++) if (mate[a] < 0) {
        const o = next[a].filter(b => mate[b] < 0);
        if (!options || o.length < options.length) { pick = a; options = o; if (o.length < 2) break; }
      }
      if (pick < 0) return true;
      for (const b of options) { mate[pick] = b; mate[b] = pick; if (solve()) return true; mate[pick] = mate[b] = -1; }
      return false;
    };
    return solve() ? mate : null;
  }

  return { around, center, corner, parse, canonical, isConnected, hasHole, unpaired, blocked, enumerate, build };
})();
if (typeof module !== 'undefined') module.exports = Chem;
