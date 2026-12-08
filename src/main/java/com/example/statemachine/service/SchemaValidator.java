package com.example.statemachine.service;

import com.example.statemachine.exception.SchemaValidationException;
import com.example.statemachine.model.StateDefinition;
import com.example.statemachine.model.StateMachineDefinition;
import com.example.statemachine.model.TransitionDefinition;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

@Component
public class SchemaValidator {

    public void validate(StateMachineDefinition definition) {
        if (definition == null) {
            throw new SchemaValidationException("Schema must not be empty");
        }
        requireText(definition.id(), "Machine id");
        requireText(definition.initialState(), "Initial state");

        if (definition.states().isEmpty()) {
            throw new SchemaValidationException("Schema must contain at least one state");
        }

        Set<String> stateIds = new HashSet<>();
        for (StateDefinition state : definition.states()) {
            if (state == null) {
                throw new SchemaValidationException("State must not be null");
            }
            requireText(state.id(), "State id");
            if (!stateIds.add(state.id())) {
                throw new SchemaValidationException("Duplicate state id: " + state.id());
            }
        }

        if (!stateIds.contains(definition.initialState())) {
            throw new SchemaValidationException(
                    "Initial state does not exist: " + definition.initialState());
        }

        for (StateDefinition state : definition.states()) {
            Set<String> eventNames = new HashSet<>();
            for (TransitionDefinition transition : state.transitions()) {
                if (transition == null) {
                    throw new SchemaValidationException(
                            "Transition must not be null in state: " + state.id());
                }
                requireText(transition.event(), "Event name in state " + state.id());
                requireText(transition.target(), "Target state in state " + state.id());

                if (!eventNames.add(transition.event())) {
                    throw new SchemaValidationException(
                            "Duplicate event '" + transition.event() + "' in state '" + state.id() + "'");
                }
                if (!stateIds.contains(transition.target())) {
                    throw new SchemaValidationException(
                            "Target state '" + transition.target() + "' does not exist");
                }
            }
        }
    }

    private void requireText(String value, String fieldName) {
        if (value == null || value.isBlank()) {
            throw new SchemaValidationException(fieldName + " must not be blank");
        }
    }
}
