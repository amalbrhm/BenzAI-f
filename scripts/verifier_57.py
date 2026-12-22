"""Contrôle indépendant du modèle Choco : énumération directe, sans solveur.

Usage : python scripts/verifier_57.py [dossier des fichiers hX_kY.json]

Les formes sont construites en ajoutant les cellules une par une, puis les paires 5/7 sont
placées par force brute. Chaque liste de solutions exportée par Demo57 est comparée au résultat.
"""
import json
import sys
from pathlib import Path

NEIGHBORS = [(0, -1), (1, 0), (1, 1), (0, 1), (-1, 0), (-1, -1)]


def canonical(cells):
    """Plus petite écriture de {(x, y): taille} parmi les 12 symétries du réseau."""
    best = None
    for mirror in (False, True):
        image = [(y, x, s) if mirror else (x, y, s) for (x, y), s in cells.items()]
        for _ in range(6):
            image = [(x - y, x, s) for x, y, s in image]
            min_x = min(c[0] for c in image)
            min_y = min(c[1] for c in image)
            key = tuple(sorted((y - min_y, x - min_x, s) for x, y, s in image))
            if best is None or key < best:
                best = key
    return best


def neighbors(cell):
    return [(cell[0] + dx, cell[1] + dy) for dx, dy in NEIGHBORS]


def has_hole(shape):
    xs, ys = [c[0] for c in shape], [c[1] for c in shape]
    box = {(x, y) for x in range(min(xs) - 1, max(xs) + 2) for y in range(min(ys) - 1, max(ys) + 2)}
    empty = box - set(shape)
    stack = [(min(xs) - 1, min(ys) - 1)]
    seen = set(stack)
    while stack:
        for n in neighbors(stack.pop()):
            if n in empty and n not in seen:
                seen.add(n)
                stack.append(n)
    return len(seen) != len(empty)


def shapes(size):
    """Toutes les formes de `size` hexagones, trous compris, à symétrie près."""
    level = {canonical({(0, 0): 6})}
    for _ in range(size - 1):
        following = set()
        for key in level:
            shape = {(x, y): 6 for y, x, _ in key}
            for cell in shape:
                for n in neighbors(cell):
                    if n not in shape:
                        following.add(canonical({**shape, n: 6}))
        level = following
    return [{(x, y): 6 for y, x, _ in key} for key in level]


def place_pairs(cells, edges, count, start=0):
    if count == 0:
        yield cells
        return
    for i in range(start, len(edges)):
        u, v = edges[i]
        if cells[u] == 6 and cells[v] == 6:
            for a, b in ((5, 7), (7, 5)):
                yield from place_pairs({**cells, u: a, v: b}, edges, count - 1, i + 1)


def is_realizable(cells):
    """Un pentagone a besoin de deux côtés libres consécutifs, un heptagone d'un côté libre."""
    for cell, size in cells.items():
        free = [n not in cells for n in neighbors(cell)]
        if size == 5 and not any(free[i] and free[(i + 1) % 6] for i in range(6)):
            return False
        if size == 7 and not any(free):
            return False
    return True


def enumerate_57(size, pairs):
    found = {}
    for shape in shapes(size):
        if has_hole(shape):
            continue
        edges = [(c, n) for c in shape for n in neighbors(c) if n in shape and c < n]
        for cells in place_pairs(shape, edges, pairs):
            found.setdefault(canonical(cells), cells)
    return found


def read(pattern):
    cells = {}
    for item in pattern.split():
        position, size = item.split(":")
        x, y = position.split(",")
        cells[int(x), int(y)] = int(size)
    return cells


def main():
    folder = Path(sys.argv[1] if len(sys.argv) > 1 else "docs/data")
    ok = True
    print(" h  k   Choco  contrôle  réalisables  temps Choco")
    for file in sorted(folder.glob("h*_k*.json")):
        data = json.loads(file.read_text(encoding="utf-8"))
        solver = {canonical(read(p)) for p in data["solutions"]}
        expected = enumerate_57(data["h"], data["k"])
        same = solver == set(expected) and len(solver) == len(data["solutions"])
        ok &= same
        realizable = sum(is_realizable(c) for c in expected.values())
        print(f"{data['h']:2} {data['k']:2} {len(data['solutions']):7} {len(expected):9} {realizable:12}"
              f"  {data['ms'] / 1000:8.1f} s  {'OK' if same else 'DIFFÉRENT'}")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
