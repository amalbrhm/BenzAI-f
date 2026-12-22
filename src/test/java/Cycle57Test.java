import application.Demo57;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;

class Cycle57Test {

    /** Sans paire 5/7, on retrouve les nombres connus de benzénoïdes (1, 3, 7, 22). */
    @ParameterizedTest
    @CsvSource({"2, 1", "3, 3", "4, 7", "5, 22"})
    void withoutPairsOnlyBenzenoidsRemain(int nbCycles, int expected) {
        assertEquals(expected, Demo57.generate(nbCycles, 0).size());
    }

    /** Valeurs recalculées par scripts/verifier_57.py, sans solveur. */
    @ParameterizedTest
    @CsvSource({"2, 1, 1", "3, 1, 5", "4, 1, 28", "4, 2, 20"})
    void countsMatchIndependentEnumeration(int nbCycles, int nbPairs, int expected) {
        assertEquals(expected, Demo57.generate(nbCycles, nbPairs).size());
    }

    /** Deux cycles et une paire : l'azulène, et rien d'autre. */
    @Test
    void azuleneIsTheOnlyTwoRingSolution() {
        assertEquals(Set.of("0,0:5 0,1:7"), Demo57.generate(2, 1));
    }
}
