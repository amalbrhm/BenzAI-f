package application;

import generator.GeneralModel;
import generator.ModelBuilder;
import generator.properties.model.ModelPropertySet;
import generator.properties.model.expression.BinaryNumericalExpression;

import java.io.IOException;
import java.io.OutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Démo en ligne de commande, sans interface graphique :
 * énumère les molécules de h cycles qui contiennent k paires pentagone / heptagone.
 *
 * Arguments : h k [fichier.json]
 */
public class Demo57 {

    private static final int MAX_DISPLAYED = 5;

    public static void main(String[] args) throws IOException {
        if (args.length < 2) {
            System.err.println("Arguments : <nombre de cycles> <nombre de paires 5/7> [fichier.json]");
            System.exit(1);
        }
        int nbCycles = Integer.parseInt(args[0]);
        int nbPairs = Integer.parseInt(args[1]);

        long begin = System.nanoTime();
        Set<String> patterns = generate(nbCycles, nbPairs);
        long time = (System.nanoTime() - begin) / 1_000_000;

        System.out.printf("%d cycles, %d paire(s) 5/7 : %d solution(s) en %.1f s%n",
                nbCycles, nbPairs, patterns.size(), time / 1000.0);
        patterns.stream().limit(MAX_DISPLAYED).forEach(pattern -> System.out.println("  " + pattern));
        if (patterns.size() > MAX_DISPLAYED)
            System.out.println("  ...");

        if (args.length > 2) {
            String solutions = patterns.stream().map(p -> "\"" + p + "\"").collect(Collectors.joining(",\n"));
            String json = "{\"h\":" + nbCycles + ",\"k\":" + nbPairs + ",\"ms\":" + time
                    + ",\"solutions\":[\n" + solutions + "\n]}\n";
            Files.write(Path.of(args[2]), json.getBytes(StandardCharsets.UTF_8));
        }
    }

    /***
     * @return une solution par ligne : "colonne,ligne:taille" pour chaque cycle
     */
    public static Set<String> generate(int nbCycles, int nbPairs) {
        PrintStream console = System.out;
        System.setOut(new PrintStream(OutputStream.nullOutputStream())); // traces du solveur
        try {
            ModelPropertySet properties = new ModelPropertySet();
            properties.getById("hexagons").addExpression(new BinaryNumericalExpression("hexagons", "=", nbCycles));
            properties.getById("nbpentagons").addExpression(new BinaryNumericalExpression("nbpentagons", "=", nbPairs));
            GeneralModel model = ModelBuilder.buildModel(properties);
            model.setInTestMode(true);
            model.solve();
            return model.getCyclePatterns();
        } finally {
            System.setOut(console);
        }
    }
}
