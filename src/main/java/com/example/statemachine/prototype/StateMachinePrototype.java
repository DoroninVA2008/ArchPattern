package com.example.statemachine.prototype;

import com.example.statemachine.model.StateDefinition;
import com.example.statemachine.model.StateMachineDefinition;
import com.example.statemachine.runtime.StateMachineInstance;

import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Prototype: keeps an immutable machine definition and creates independent instances.
 * The definition is shared safely; the current state belongs to each instance.
 */
public final class StateMachinePrototype implements Cloneable {

    private final long schemaVersion;
    private final StateMachineDefinition definition;
    private final Map<String, StateDefinition> statesById;

    public StateMachinePrototype(long schemaVersion, StateMachineDefinition definition) {
        this.schemaVersion = schemaVersion;
        this.definition = definition;
        this.statesById = definition.states().stream()
                .collect(Collectors.toUnmodifiableMap(
                        StateDefinition::id,
                        Function.identity()
                ));
    }

    /**
     * Prototype pattern: make a separate prototype copy.
     * The schema is immutable, so sharing its definition is safe.
     */
    @Override
    public StateMachinePrototype clone() {
        return new StateMachinePrototype(schemaVersion, definition);
    }

    public StateMachineInstance createInstance(String sessionId) {
        // Each call creates a new object with its own currentState.
        return new StateMachineInstance(
                sessionId,
                definition.id(),
                schemaVersion,
                definition.initialState(),
                statesById
        );
    }

    public long getSchemaVersion() {
        return schemaVersion;
    }

    public StateMachineDefinition getDefinition() {
        return definition;
    }
}
