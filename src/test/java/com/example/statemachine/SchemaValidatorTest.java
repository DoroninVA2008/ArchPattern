package com.example.statemachine;

import com.example.statemachine.exception.SchemaValidationException;
import com.example.statemachine.model.StateDefinition;
import com.example.statemachine.model.StateMachineDefinition;
import com.example.statemachine.model.TransitionDefinition;
import com.example.statemachine.service.SchemaValidator;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SchemaValidatorTest {

    private final SchemaValidator validator = new SchemaValidator();

    @Test
    void shouldAcceptValidSchema() {
        StateMachineDefinition definition = new StateMachineDefinition(
                "machine",
                "start",
                List.of(
                        new StateDefinition("start", List.of(
                                new TransitionDefinition("next", "end")
                        )),
                        new StateDefinition("end", List.of())
                )
        );

        assertDoesNotThrow(() -> validator.validate(definition));
    }

    @Test
    void shouldRejectUnknownTargetState() {
        StateMachineDefinition definition = new StateMachineDefinition(
                "machine",
                "start",
                List.of(
                        new StateDefinition("start", List.of(
                                new TransitionDefinition("next", "missing")
                        ))
                )
        );

        assertThrows(SchemaValidationException.class, () -> validator.validate(definition));
    }

    @Test
    void shouldRejectDuplicateStateIds() {
        StateMachineDefinition definition = new StateMachineDefinition(
                "machine",
                "start",
                List.of(
                        new StateDefinition("start", List.of()),
                        new StateDefinition("start", List.of())
                )
        );

        assertThrows(SchemaValidationException.class, () -> validator.validate(definition));
    }
}
