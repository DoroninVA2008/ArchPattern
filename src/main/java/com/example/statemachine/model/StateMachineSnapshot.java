package com.example.statemachine.model;

import java.util.List;

public record StateMachineSnapshot(
        String sessionId,
        String machineId,
        long schemaVersion,
        String currentState,
        List<String> availableEvents,
        List<TransitionDefinition> availableTransitions
) {
}
