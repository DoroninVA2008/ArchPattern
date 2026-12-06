package com.example.statemachine;

import com.example.statemachine.exception.IllegalEventException;
import com.example.statemachine.model.StateDefinition;
import com.example.statemachine.model.StateMachineDefinition;
import com.example.statemachine.model.TransitionDefinition;
import com.example.statemachine.prototype.StateMachinePrototype;
import com.example.statemachine.runtime.StateMachineInstance;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class StateMachineInstanceTest {

    private StateMachinePrototype prototype() {
        StateMachineDefinition definition = new StateMachineDefinition(
                "test-machine",
                "start",
                List.of(
                        new StateDefinition("start", List.of(
                                new TransitionDefinition("begin", "process")
                        )),
                        new StateDefinition("process", List.of(
                                new TransitionDefinition("finish", "end"),
                                new TransitionDefinition("cancel", "start")
                        )),
                        new StateDefinition("end", List.of())
                )
        );

        return new StateMachinePrototype(1, definition);
    }

    @Test
    void shouldMoveToNextStateWhenEventIsAllowed() {
        StateMachineInstance instance = prototype().createInstance("client-1");

        var result = instance.sendEvent("begin");

        assertEquals("process", result.currentState());
        assertEquals(List.of("finish", "cancel"), result.availableEvents());
    }

    @Test
    void shouldThrowIllegalWhenEventIsNotAllowed() {
        StateMachineInstance instance = prototype().createInstance("client-1");

        IllegalEventException exception = assertThrows(
                IllegalEventException.class,
                () -> instance.sendEvent("finish")
        );

        assertEquals("start", exception.getCurrentState());
        assertEquals(List.of("begin"), exception.getAvailableEvents());
    }

    @Test
    void shouldKeepInstancesIndependent() {
        StateMachinePrototype prototype = prototype();
        StateMachineInstance first = prototype.createInstance("client-1");
        StateMachineInstance second = prototype.createInstance("client-2");

        first.sendEvent("begin");

        assertEquals("process", first.snapshot().currentState());
        assertEquals("start", second.snapshot().currentState());
    }
}
