package com.example.statemachine.model;

import com.example.statemachine.prototype.StateMachinePrototype;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;

public record SchemaVersion(
        @JsonIgnore StateMachinePrototype prototype,
        Instant uploadedAt
) {
    @JsonProperty("version")
    public long version() {
        return prototype.getSchemaVersion();
    }

    @JsonProperty("definition")
    public StateMachineDefinition definition() {
        return prototype.getDefinition();
    }
}
