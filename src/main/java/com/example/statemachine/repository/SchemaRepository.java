package com.example.statemachine.repository;

import com.example.statemachine.exception.SchemaNotFoundException;
import com.example.statemachine.model.SchemaVersion;
import com.example.statemachine.model.StateMachineDefinition;
import com.example.statemachine.prototype.StateMachinePrototype;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Repository
public class SchemaRepository {

    private final Map<Long, SchemaVersion> versions = new ConcurrentHashMap<>();
    private volatile SchemaVersion latest;

    public synchronized SchemaVersion publish(StateMachineDefinition definition) {
        long version = latest == null ? 1 : latest.version() + 1;
        StateMachinePrototype prototype = new StateMachinePrototype(version, definition);
        SchemaVersion publication = new SchemaVersion(prototype, Instant.now());
        versions.put(version, publication);
        latest = publication;
        return publication;
    }

    public SchemaVersion getLatest() {
        SchemaVersion publication = latest;
        if (publication == null) {
            throw new IllegalStateException("No schema has been uploaded yet");
        }
        return publication;
    }

    public SchemaVersion getVersion(long version) {
        SchemaVersion publication = versions.get(version);
        if (publication == null) {
            throw new SchemaNotFoundException(version);
        }
        return publication;
    }
}
