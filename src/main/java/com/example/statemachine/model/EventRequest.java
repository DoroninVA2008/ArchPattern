package com.example.statemachine.model;

import jakarta.validation.constraints.NotBlank;

public record EventRequest(
        @NotBlank(message = "Event must not be blank")
        String event
) {
}
