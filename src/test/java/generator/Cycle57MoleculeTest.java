package generator;

import benzenoid.Benzenoid;
import generator.properties.model.ModelPropertySet;
import generator.properties.model.expression.BinaryNumericalExpression;
import generator.properties.model.expression.SubjectExpression;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import utils.HexNeighborhood;

import java.util.HashSet;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;

class Cycle57MoleculeTest {

    private static ModelPropertySet properties(int nbCycles, int nbPairs) {
        ModelPropertySet properties = new ModelPropertySet();
        properties.getById("hexagons").addExpression(new BinaryNumericalExpression("hexagons", "=", nbCycles));
        properties.getById("nbpentagons").addExpression(new BinaryNumericalExpression("nbpentagons", "=", nbPairs));
        return properties;
    }

    private static GeneralModel solve(ModelPropertySet properties) {
        GeneralModel model = ModelBuilder.buildModel(properties);
        model.setInTestMode(true);
        model.solve();
        return model;
    }

    /** Relit la molécule telle que l'application la dessine : voisinage et taille de chaque cycle. */
    private static String readBack(Benzenoid molecule) {
        int n = molecule.getNbHexagons();
        int[][] cells = new int[n][];
        cells[0] = new int[]{0, 0, molecule.getCycleSize(0)};
        for (int pass = 0; pass < n; pass++)
            for (int i = 0; i < n; i++)
                for (HexNeighborhood side : HexNeighborhood.values()) {
                    int j = molecule.getDualGraph()[i][side.getIndex()];
                    if (cells[i] != null && j != -1 && cells[j] == null)
                        cells[j] = new int[]{cells[i][0] + side.dx(), cells[i][1] + side.dy(), molecule.getCycleSize(j)};
                }
        return CyclePattern.canonicalKey(cells);
    }

    @ParameterizedTest
    @CsvSource({"3, 1", "4, 1", "4, 2", "5, 1", "5, 2"})
    void drawnMoleculesAreTheSolverSolutions(int nbCycles, int nbPairs) {
        GeneralModel model = solve(properties(nbCycles, nbPairs));
        Set<String> drawn = new HashSet<>();
        for (Benzenoid molecule : model.getResultSolver().getMolecules()) {
            assertEquals(nbPairs, molecule.getNbPentagons());
            assertEquals(nbPairs, molecule.getNbHeptagons());
            drawn.add(readBack(molecule));
        }
        assertEquals(model.getCyclePatterns(), drawn);
    }

    /** Les critères se combinent : 17 des 28 structures à 4 cycles et une paire sont catacondensées. */
    @Test
    void pairsCombineWithOtherCriterions() {
        ModelPropertySet properties = properties(4, 1);
        properties.getById("catacondensed").addExpression(new SubjectExpression("catacondensed"));
        assertEquals(17, solve(properties).getCyclePatterns().size());
    }
}
