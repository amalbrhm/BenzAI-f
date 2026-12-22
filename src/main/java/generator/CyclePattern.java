package generator;

import java.util.Arrays;

/**
 * Forme canonique d'une molécule étiquetée (cellules de la grille et taille de chaque cycle).
 * Deux solutions égales à une translation, une rotation ou une réflexion près ont la même clé.
 */
final class CyclePattern {

    private CyclePattern() {
    }

    /***
     * @param cells triplets {colonne, ligne, taille du cycle}
     * @return la plus petite écriture parmi les 12 symétries du réseau hexagonal
     */
    static String canonicalKey(int[][] cells) {
        String best = null;
        for (int mirror = 0; mirror < 2; mirror++) {
            for (int turns = 0; turns < 6; turns++) {
                String key = write(cells, mirror == 1, turns);
                if (best == null || key.compareTo(best) < 0)
                    best = key;
            }
        }
        return best;
    }

    private static String write(int[][] cells, boolean mirror, int turns) {
        int[][] image = new int[cells.length][];
        int minX = Integer.MAX_VALUE;
        int minY = Integer.MAX_VALUE;
        for (int i = 0; i < cells.length; i++) {
            int x = mirror ? cells[i][1] : cells[i][0];
            int y = mirror ? cells[i][0] : cells[i][1];
            for (int t = 0; t < turns; t++) { // rotation de 60 degrés
                int previousX = x;
                x = previousX - y;
                y = previousX;
            }
            image[i] = new int[]{x, y, cells[i][2]};
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
        }
        Arrays.sort(image, (a, b) -> a[1] != b[1] ? a[1] - b[1] : a[0] - b[0]);
        StringBuilder builder = new StringBuilder();
        for (int[] cell : image)
            builder.append(cell[0] - minX).append(',').append(cell[1] - minY).append(':').append(cell[2]).append(' ');
        return builder.toString().trim();
    }
}
