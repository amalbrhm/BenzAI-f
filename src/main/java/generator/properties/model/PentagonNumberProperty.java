package generator.properties.model;

import constraints.PentagonNumberConstraint;
import generator.properties.model.filters.PentagonNumberFilter;
import view.generator.ChoiceBoxCriterion;
import view.generator.boxes.HBoxPentagonNumberCriterion;
import view.generator.boxes.HBoxModelCriterion;
import view.primaryStage.ScrollPaneWithPropertyList;

public class PentagonNumberProperty extends ModelProperty {

    public PentagonNumberProperty() {
        super("nbpentagons", "Number of pentagons", new PentagonNumberConstraint(), new PentagonNumberFilter());
    }

    @Override
    public HBoxModelCriterion makeHBoxCriterion(ScrollPaneWithPropertyList parent, ChoiceBoxCriterion choiceBoxCriterion) {
        return new HBoxPentagonNumberCriterion(parent, choiceBoxCriterion);
    }
}
