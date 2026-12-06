package com.example.statemachine.model;

import java.util.List;

public record StateMachineDefinition(
        String id,
        String initialState,
        List<StateDefinition> states
) {
    public StateMachineDefinition {
        states = states == null ? List.of() : List.copyOf(states);
    }
}
