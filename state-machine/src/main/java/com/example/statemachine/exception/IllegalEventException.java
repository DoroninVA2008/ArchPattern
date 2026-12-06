package com.example.statemachine.exception;

import java.util.List;

public class IllegalEventException extends RuntimeException {

    private final String event;
    private final String currentState;
    private final List<String> availableEvents;

    public IllegalEventException(String event, String currentState, List<String> availableEvents) {
        super("Event '" + event + "' is not available in state '" + currentState + "'");
        this.event = event;
        this.currentState = currentState;
        this.availableEvents = List.copyOf(availableEvents);
    }

    public String getEvent() {
        return event;
    }

    public String getCurrentState() {
        return currentState;
    }

    public List<String> getAvailableEvents() {
        return availableEvents;
    }
}
