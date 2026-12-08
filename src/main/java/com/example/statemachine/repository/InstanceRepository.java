package com.example.statemachine.repository;

import com.example.statemachine.exception.SessionNotFoundException;
import com.example.statemachine.model.StateMachineSnapshot;
import com.example.statemachine.runtime.StateMachineInstance;
import org.springframework.stereotype.Repository;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

@Repository
public class InstanceRepository {

    private final Map<String, Session> sessions = new ConcurrentHashMap<>();

    public void save(StateMachineInstance instance) {
        sessions.put(instance.snapshot().sessionId(), new Session(instance));
    }

    public Session findById(String sessionId) {
        Session session = sessions.get(sessionId);
        if (session == null) {
            throw new SessionNotFoundException(sessionId);
        }
        return session;
    }

    public static final class Session {
        private StateMachineInstance instance;

        private Session(StateMachineInstance instance) {
            this.instance = instance;
        }

        public synchronized StateMachineSnapshot snapshot() {
            return instance.snapshot();
        }

        public synchronized StateMachineSnapshot sendEvent(String event) {
            return instance.sendEvent(event);
        }

        // Lock the session entry so the monitor stays the same when its instance changes.
        public synchronized StateMachineSnapshot replace(Supplier<StateMachineInstance> replacement) {
            instance = replacement.get();
            return instance.snapshot();
        }
    }
}
