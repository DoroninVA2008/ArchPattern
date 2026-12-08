package com.example.statemachine;

import com.example.statemachine.model.StateDefinition;
import com.example.statemachine.model.StateMachineDefinition;
import com.example.statemachine.model.StateMachineSnapshot;
import com.example.statemachine.model.TransitionDefinition;
import com.example.statemachine.repository.InstanceRepository;
import com.example.statemachine.repository.SchemaRepository;
import com.example.statemachine.runtime.StateMachineInstance;
import com.example.statemachine.service.StateMachineService;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeoutException;

import static java.util.concurrent.TimeUnit.MILLISECONDS;
import static java.util.concurrent.TimeUnit.SECONDS;
import static org.junit.jupiter.api.Assertions.*;

class SchemaVersionIsolationTest {

    @Test
    void oldSessionKeepsOldSchemaUntilReload() {
        SchemaRepository schemas = new SchemaRepository();
        InstanceRepository instances = new InstanceRepository();
        StateMachineService service = new StateMachineService(schemas, instances);

        schemas.publish(new StateMachineDefinition(
                "machine-v1",
                "start-v1",
                List.of(new StateDefinition("start-v1", List.of(
                        new TransitionDefinition("next", "end-v1")
                )), new StateDefinition("end-v1", List.of()))
        ));

        var oldSession = service.createSession();
        assertEquals(1, oldSession.schemaVersion());
        assertEquals("start-v1", oldSession.currentState());

        schemas.publish(new StateMachineDefinition(
                "machine-v2",
                "start-v2",
                List.of(new StateDefinition("start-v2", List.of(
                        new TransitionDefinition("go", "end-v2")
                )), new StateDefinition("end-v2", List.of()))
        ));

        // Existing session remains on v1 until it explicitly reloads.
        var stillOld = service.getSession(oldSession.sessionId());
        assertEquals(1, stillOld.schemaVersion());
        assertEquals("start-v1", stillOld.currentState());

        var reloaded = service.reload(oldSession.sessionId());
        assertEquals(2, reloaded.schemaVersion());
        assertEquals("start-v2", reloaded.currentState());
    }

    @Test
    void reloadWaitsForInFlightEventOnlyInTheSameSession() throws Exception {
        SchemaRepository schemas = new SchemaRepository();
        InstanceRepository instances = new InstanceRepository();
        StateMachineService service = new StateMachineService(schemas, instances);
        StateDefinition start = new StateDefinition("start", List.of(new TransitionDefinition("next", "end")));
        StateDefinition end = new StateDefinition("end", List.of());
        schemas.publish(new StateMachineDefinition("first", "start", List.of(start, end)));
        var secondSession = service.createSession();
        schemas.publish(new StateMachineDefinition("second", "new-start", List.of(
                new StateDefinition("new-start", List.of())
        )));

        CountDownLatch eventEntered = new CountDownLatch(1);
        CountDownLatch releaseEvent = new CountDownLatch(1);
        CountDownLatch reloadStarted = new CountDownLatch(1);
        instances.save(new StateMachineInstance("first-session", "first", 1, "start",
                Map.of("start", start, "end", end)) {
            @Override
            public StateMachineSnapshot sendEvent(String event) {
                eventEntered.countDown();
                try {
                    assertTrue(releaseEvent.await(5, SECONDS));
                } catch (InterruptedException exception) {
                    Thread.currentThread().interrupt();
                    throw new AssertionError(exception);
                }
                return super.sendEvent(event);
            }
        });

        try (var executor = Executors.newFixedThreadPool(3)) {
            var event = executor.submit(() -> service.sendEvent("first-session", "next"));
            var reload = executor.submit(() -> {
                assertTrue(eventEntered.await(5, SECONDS));
                reloadStarted.countDown();
                return service.reload("first-session");
            });
            try {
                assertTrue(reloadStarted.await(5, SECONDS));
                assertThrows(TimeoutException.class, () -> reload.get(200, MILLISECONDS));
                var independent = executor.submit(() -> service.sendEvent(secondSession.sessionId(), "next"));
                assertEquals("end", independent.get(2, SECONDS).currentState());
            } finally {
                releaseEvent.countDown();
            }

            assertEquals("end", event.get(5, SECONDS).currentState());
            var reloaded = reload.get(5, SECONDS);
            assertEquals("first-session", reloaded.sessionId());
            assertEquals(2, reloaded.schemaVersion());
            assertEquals("new-start", reloaded.currentState());
            assertEquals(reloaded, service.getSession("first-session"));
        }
    }
}
