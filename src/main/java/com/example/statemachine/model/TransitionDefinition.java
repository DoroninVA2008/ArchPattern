package com.example.statemachine.model;

public record TransitionDefinition(
        String event,
        String target
) {
}
