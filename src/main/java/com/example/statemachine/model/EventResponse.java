package com.example.statemachine.model;

public record EventResponse(
        String status,
        String message,
        StateMachineSnapshot machine
) {
}
