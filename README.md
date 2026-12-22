<img src="docs/logo.svg" alt="Logo BenzAI 5/7" width="72" align="right">

# BenzAI 5/7 : générer des molécules avec des pentagones et des heptagones

Par [Amy](https://amalbrhm.github.io/) · stage 2025, Aix-Marseille Université · extension du logiciel [BenzAI](https://github.com/benzAI-team/BenzAI) · Java, [Choco Solver](https://choco-solver.org/), JavaFX.

**BenzAI** énumère les *benzénoïdes*, des molécules planes faites d'hexagones de carbone, à partir de critères choisis par le chimiste. Ce projet lui ajoute un cas que les hexagones seuls ne couvrent pas : remplacer des paires d'hexagones voisins par un **pentagone** et un **heptagone**. L'exemple le plus simple transforme le naphtalène en azulène, de même formule C₁₀H₈.

### Gains et résultats en bref

| Cycles | Hexagones seuls | Avec paires 5/7 | Total | Gain |
|---|---|---|---|---|
| 4 | 7 | 48 | 55 | ×8 |
| 5 | 22 | 371 | 393 | ×18 |
| **6** | **81** | **3 356** | **3 437** | **×42** |

- **16 listes sur 16 sont identiques** à celles d'un programme de contrôle écrit sans solveur ([`scripts/verifier_57.py`](scripts/verifier_57.py)), jusqu'à 4 354 structures.
- **Aucun doublon** : une molécule tournée, retournée ou déplacée n'est comptée qu'une fois.
- **Critères combinables** : par exemple, 17 des 28 structures à 4 cycles et une paire sont catacondensées.

## Démo rapide

Il faut un JDK 17 ou plus récent et Maven.

```bash
mvn -q compile exec:java "-Dexec.mainClass=application.Demo57" "-Dexec.args=4 1"
```

```
4 cycles, 1 paire(s) 5/7 : 28 solution(s) en 1.3 s
  0,0:5 0,1:7 1,2:6 2,3:6
  ...
```

Les deux arguments sont le nombre de cycles et le nombre de paires. Chaque solution s'écrit `colonne,ligne:taille` pour chacun de ses cycles.

## Interface web

Le dossier [`docs/`](docs/) contient une page sans dépendance qui explique le problème et permet de tester la solution : galerie des structures trouvées par Choco, grille à modifier avec contraintes vérifiées en direct, dessin de la molécule et de sa formule.

```bash
python -m http.server -d docs 8000   # puis http://localhost:8000
```

## Application BenzAI

```bash
mvn compile exec:java
```

Dans le générateur, les critères **Number of pentagons** et **Number of heptagons** s'ajoutent au nombre d'hexagones, qui compte ici tous les cycles. Les pentagones sont dessinés en turquoise et les heptagones en orange :

![Molécules à 4 cycles et une paire 5/7, dessinées par l'application](docs/apercu-application.png)

## Modèle

Le code se trouve dans [`Cycle57MatchingConstraint`](src/main/java/constraints/Cycle57MatchingConstraint.java). BenzAI fournit déjà une molécule connexe et sans trou, posée sur une grille hexagonale. On ajoute :

- `cycle[i] ∈ {0, 5, 6, 7}` pour chaque case de la grille (0 = case vide) ;
- un graphe de paires, sous-graphe de la molécule, où chaque case a un degré de 0 ou 1 (couplage) ;
- `cycle[u] + cycle[v] = 12` pour chaque paire, donc un 5 et un 7 ;
- hors paire, une case est vide ou hexagonale ;
- nombre de paires = nombre de pentagones = nombre d'heptagones.

Les *no-goods* de BenzAI ne connaissent que la forme d'une molécule, pas la taille de ses cycles. Les solutions symétriques sont donc filtrées par une forme canonique ([`CyclePattern`](src/main/java/generator/CyclePattern.java)). Sans critère 5/7, BenzAI fonctionne comme avant.

### Limites

- Le modèle décrit la taille des cycles et leur voisinage, pas la géométrie 3D ni la stabilité. Une même structure peut correspondre à plusieurs molécules, selon l'atome déplacé.
- Environ 1 structure sur 10 ne peut pas être dessinée à plat (un pentagone a besoin de deux côtés libres consécutifs, un heptagone d'un côté libre). Ce critère est vérifié après coup, il n'est pas dans le modèle.
- Pour simplement tout lister, une énumération directe est plus rapide que Choco. L'intérêt des contraintes est de pouvoir ajouter des critères sans réécrire l'algorithme.

## Résultats détaillés

| Cycles | Paires | Structures | Dessinables à plat | Temps Choco |
|---|---|---|---|---|
| 5 | 1 | 150 | 141 | 2,7 s |
| 5 | 2 | 221 | 209 | 3,1 s |
| 6 | 1 | 813 | 744 | 23,0 s |
| 6 | 2 | 1 995 | 1 774 | 70,0 s |
| 6 | 3 | 548 | 489 | 61,3 s |
| 7 | 1 | 4 354 | 3 900 | 164,5 s |

Temps mesurés sur une machine à 4 cœurs, plusieurs recherches tournant en même temps. Les listes complètes sont dans [`docs/data/`](docs/data/). Pour les refaire et les contrôler :

```bash
mvn -q compile exec:java "-Dexec.mainClass=application.Demo57" "-Dexec.args=6 2 docs/data/h6_k2.json"
python scripts/verifier_57.py
mvn test
```

## Origine et licence

Ce dépôt part du code de [BenzAI](https://github.com/benzAI-team/BenzAI), développé par l'équipe BenzAI et distribué sous licence [GPL v3](LICENSE). L'apport de ce projet se limite aux cycles à 5 et 7 : modèle, critères, dessin, démo, tests et interface web. Licences des bibliothèques : [3rd-party-licenses.md](3rd-party-licenses.md).
