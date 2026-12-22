package view.generator.boxes;

import generator.properties.model.ModelPropertySet;
import generator.properties.model.expression.BinaryNumericalExpression;
import view.generator.ChoiceBoxCriterion;
import view.primaryStage.ScrollPaneWithPropertyList;

public class HBoxHeptagonNumberCriterion extends HBoxBoundingCriterion {

    public HBoxHeptagonNumberCriterion(ScrollPaneWithPropertyList parent, ChoiceBoxCriterion choiceBoxCriterion) {
        super(parent, choiceBoxCriterion);
    }

    @Override
    public void addPropertyExpression(ModelPropertySet modelPropertySet) {
        if (isValid())
            modelPropertySet.getById("nbheptagons").addExpression(new BinaryNumericalExpression("nbheptagons",
                    getOperatorChoiceBox().getValue(), Integer.decode(getFieldValue().getText())));
    }

    /** Le nombre de cycles à 5 ou 7 ne borne pas la taille de la molécule. */
    @Override
    public boolean isBounding() {
        return false;
    }
}
