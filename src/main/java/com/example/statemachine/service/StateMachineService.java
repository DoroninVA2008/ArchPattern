package com.example.statemachine.service;

import com.example.statemachine.model.StateMachineSnapshot;
import com.example.statemachine.prototype.StateMachinePrototype;
import com.example.statemachine.repository.InstanceRepository;
import com.example.statemachine.repository.SchemaRepository;
import com.example.statemachine.runtime.StateMachineInstance;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class StateMachineService {

    private final SchemaRepository schemaRepository;
    private final InstanceRepository instanceRepository;

    public StateMachineService(
            SchemaRepository schemaRepository,
            InstanceRepository instanceRepository
    ) {
        this.schemaRepository = schemaRepository;
        this.instanceRepository = instanceRepository;
    }

    public StateMachineSnapshot createSession() {
        String sessionId = UUID.randomUUID().toString();
        StateMachineInstance instance = createFromLatestSchema(sessionId);
        instanceRepository.save(instance);

        return instance.snapshot();
    }

    public StateMachineSnapshot getSession(String sessionId) {
        return instanceRepository.findById(sessionId).snapshot();
    }

    public StateMachineSnapshot sendEvent(String sessionId, String event) {
        return instanceRepository.findById(sessionId).sendEvent(event);
    }

    public StateMachineSnapshot reload(String sessionId) {
        return instanceRepository.findById(sessionId).replace(() -> createFromLatestSchema(sessionId));
    }

    private StateMachineInstance createFromLatestSchema(String sessionId) {
        StateMachinePrototype prototype = schemaRepository.getLatest().prototype().clone();
        return prototype.createInstance(sessionId);
    }
}
