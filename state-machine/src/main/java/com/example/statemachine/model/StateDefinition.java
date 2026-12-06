package com.example.statemachine.model;

import java.util.List;

public record StateDefinition(
        String id,
        List<TransitionDefinition> transitions
) {
    public StateDefinition {
        transitions = transitions == null ? List.of() : List.copyOf(transitions);
    }
}
