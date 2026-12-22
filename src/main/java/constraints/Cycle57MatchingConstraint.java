package constraints;

import generator.GeneralModel;
import org.chocosolver.solver.Model;
import org.chocosolver.solver.constraints.Constraint;
import org.chocosolver.solver.variables.BoolVar;
import org.chocosolver.solver.variables.IntVar;
import org.chocosolver.solver.variables.UndirectedGraphVar;
import org.chocosolver.util.objects.graphs.UndirectedGraph;
import org.chocosolver.util.objects.setDataStructures.SetType;

/**
 * Remplacement de paires d'hexagones adjacents par des paires pentagone / heptagone.
 *
 * Les paires forment un couplage (matching) du graphe des hexagones : un hexagone appartient
 * à une paire au plus. Chaque cellule i de la grille porte une variable cycle_i :
 *   0 = cellule vide, 5 = pentagone, 6 = hexagone, 7 = heptagone.
 */
public class Cycle57MatchingConstraint extends BenzAIConstraint {

    private final UndirectedGraph gubGraph;

    private UndirectedGraphVar matchingVar;
    private IntVar nbPentagons;
    private IntVar nbHeptagons;

    /** @param gub graphe de toutes les cellules de la grille et de leurs adjacences */
    public Cycle57MatchingConstraint(UndirectedGraph gub) {
        this.gubGraph = gub;
    }

    @Override
    public void buildVariables() {
        GeneralModel generalModel = getGeneralModel();
        Model model = generalModel.getChocoModel();
        int n = gubGraph.getNbMaxNodes();

        UndirectedGraph emptyGraph = new UndirectedGraph(model, n, SetType.LINKED_LIST, false);
        matchingVar = model.graphVar("cycle57Pairs", emptyGraph, gubGraph);
        generalModel.setCycle57MatchingVar(matchingVar);

        nbPentagons = model.intVar("nbPentagons", 0, n / 2);
        nbHeptagons = model.intVar("nbHeptagons", 0, n / 2);
        generalModel.setNbPentagonsVar(nbPentagons);
        generalModel.setNbHeptagonsVar(nbHeptagons);

        IntVar[] cycleVars = new IntVar[n];
        for (int i = 0; i < n; i++)
            cycleVars[i] = model.intVar("cycle_" + i, new int[]{0, 5, 6, 7});
        generalModel.setCycleVars(cycleVars);
    }

    @Override
    public void postConstraints() {
        GeneralModel generalModel = getGeneralModel();
        Model model = generalModel.getChocoModel();
        IntVar[] cycleVars = generalModel.getCycleVars();
        BoolVar[] hexagonVars = generalModel.getHexBoolVars();
        int n = gubGraph.getNbMaxNodes();

        // 1. Les paires forment un couplage inclus dans la molécule
        model.subgraph(matchingVar, generalModel.getGraphVar()).post();
        IntVar[] degrees = model.intVarArray("pairDegree", n, 0, 1);
        model.degrees(matchingVar, degrees).post();

        // 2. Une paire apporte exactement un pentagone et un heptagone
        model.nbEdges(matchingVar, nbPentagons).post();
        model.arithm(nbPentagons, "=", nbHeptagons).post();

        // 3. Les deux cycles d'une paire sont l'un un pentagone, l'autre un heptagone
        for (int u = 0; u < n; u++) {
            for (int v : gubGraph.getNeighborsOf(u)) {
                if (u < v) {
                    BoolVar pair = model.boolVar("pair_" + u + "_" + v);
                    model.edgeChanneling(matchingVar, pair, u, v).post();
                    model.ifThen(pair, model.arithm(cycleVars[u], "+", cycleVars[v], "=", 12));
                }
            }
        }

        for (int i = 0; i < n; i++) {
            // 4. cycle_i = 0 si et seulement si la cellule est vide
            model.reifyXneC(cycleVars[i], 0, hexagonVars[i]);
            // 5. Une cellule hors paire est vide ou hexagonale ; une cellule d'une paire ne l'est pas
            Constraint outsidePairs = model.member(cycleVars[i], new int[]{0, 6});
            model.ifThenElse(model.arithm(degrees[i], "=", 0), outsidePairs,
                    model.member(cycleVars[i], new int[]{5, 7}));
        }
    }

    @Override
    public void addVariables() {
        // DO_NOTHING
    }

    @Override
    public void changeSolvingStrategy() {
        // DO_NOTHING
    }

    @Override
    public void changeGraphVertices() {
        // DO_NOTHING
    }
}
