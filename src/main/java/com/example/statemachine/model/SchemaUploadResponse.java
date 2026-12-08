package com.example.statemachine.model;

import java.time.Instant;

public record SchemaUploadResponse(
        long version,
        String machineId,
        Instant uploadedAt,
        String message
) {
}
