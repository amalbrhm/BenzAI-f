package generator.properties.model;

import constraints.HeptagonNumberConstraint;
import generator.properties.model.filters.HeptagonNumberFilter;
import view.generator.ChoiceBoxCriterion;
import view.generator.boxes.HBoxHeptagonNumberCriterion;
import view.generator.boxes.HBoxModelCriterion;
import view.primaryStage.ScrollPaneWithPropertyList;

public class HeptagonNumberProperty extends ModelProperty {

    public HeptagonNumberProperty() {
        super("nbheptagons", "Number of heptagons", new HeptagonNumberConstraint(), new HeptagonNumberFilter());
    }

    @Override
    public HBoxModelCriterion makeHBoxCriterion(ScrollPaneWithPropertyList parent, ChoiceBoxCriterion choiceBoxCriterion) {
        return new HBoxHeptagonNumberCriterion(parent, choiceBoxCriterion);
    }
}
