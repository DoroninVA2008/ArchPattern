package com.example.statemachine.runtime;

import com.example.statemachine.exception.IllegalEventException;
import com.example.statemachine.model.StateDefinition;
import com.example.statemachine.model.StateMachineSnapshot;
import com.example.statemachine.model.TransitionDefinition;

import java.util.List;
import java.util.Map;

public class StateMachineInstance {

    private final String sessionId;
    private final String machineId;
    private final long schemaVersion;
    private final Map<String, StateDefinition> statesById;

    private String currentState;

    public StateMachineInstance(
            String sessionId,
            String machineId,
            long schemaVersion,
            String initialState,
            Map<String, StateDefinition> statesById
    ) {
        this.sessionId = sessionId;
        this.machineId = machineId;
        this.schemaVersion = schemaVersion;
        this.currentState = initialState;
        this.statesById = statesById;
    }

    /**
     * Synchronized so two events for the same session cannot change state simultaneously.
     */
    public synchronized StateMachineSnapshot sendEvent(String event) {
        StateDefinition state = statesById.get(currentState);

        List<String> availableEvents = getAvailableEvents(state);

        TransitionDefinition matchingTransition = state.transitions().stream()
                .filter(transition -> transition.event().equals(event))
                .findFirst()
                .orElse(null);

        if (matchingTransition == null) {
            throw new IllegalEventException(event, currentState, availableEvents);
        }

        currentState = matchingTransition.target();
        return snapshot();
    }

    public synchronized StateMachineSnapshot snapshot() {
        StateDefinition state = statesById.get(currentState);
        return new StateMachineSnapshot(
                sessionId,
                machineId,
                schemaVersion,
                currentState,
                getAvailableEvents(state),
                state.transitions()
        );
    }

    private List<String> getAvailableEvents(StateDefinition state) {
        return state.transitions().stream()
                .map(TransitionDefinition::event)
                .toList();
    }
}
