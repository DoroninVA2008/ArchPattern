package com.example.statemachine.controller;

import com.example.statemachine.model.EventRequest;
import com.example.statemachine.model.EventResponse;
import com.example.statemachine.model.StateMachineSnapshot;
import com.example.statemachine.service.StateMachineService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sessions")
public class StateMachineController {

    private final StateMachineService stateMachineService;

    public StateMachineController(StateMachineService stateMachineService) {
        this.stateMachineService = stateMachineService;
    }

    @PostMapping
    public StateMachineSnapshot createSession() {
        return stateMachineService.createSession();
    }

    @GetMapping("/{sessionId}")
    public StateMachineSnapshot getSession(@PathVariable String sessionId) {
        return stateMachineService.getSession(sessionId);
    }

    @PostMapping("/{sessionId}/events")
    public EventResponse sendEvent(
            @PathVariable String sessionId,
            @Valid @RequestBody EventRequest request
    ) {
        StateMachineSnapshot snapshot =
                stateMachineService.sendEvent(sessionId, request.event());

        return new EventResponse("SUCCESS", "Event processed", snapshot);
    }

    @PostMapping("/{sessionId}/reload")
    public StateMachineSnapshot reload(@PathVariable String sessionId) {
        return stateMachineService.reload(sessionId);
    }
}
