package com.example.statemachine.controller;

import com.example.statemachine.exception.IllegalEventException;
import com.example.statemachine.exception.SchemaNotFoundException;
import com.example.statemachine.exception.SchemaValidationException;
import com.example.statemachine.exception.SessionNotFoundException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(IllegalEventException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalEvent(IllegalEventException exception) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                "status", "Illegal",
                "message", exception.getMessage(),
                "event", exception.getEvent(),
                "currentState", exception.getCurrentState(),
                "availableEvents", exception.getAvailableEvents()
        ));
    }

    @ExceptionHandler(SchemaValidationException.class)
    public ResponseEntity<Map<String, String>> handleSchemaValidation(
            SchemaValidationException exception
    ) {
        return ResponseEntity.badRequest().body(Map.of(
                "status", "INVALID_SCHEMA",
                "message", exception.getMessage()
        ));
    }

    @ExceptionHandler({SessionNotFoundException.class, SchemaNotFoundException.class})
    public ResponseEntity<Map<String, String>> handleNotFound(
            RuntimeException exception
    ) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                "status", "NOT_FOUND",
                "message", exception.getMessage()
        ));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> handleIllegalState(
            IllegalStateException exception
    ) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(Map.of(
                "status", "NOT_READY",
                "message", exception.getMessage()
        ));
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception exception,
            Object body,
            HttpHeaders headers,
            HttpStatusCode statusCode,
            WebRequest request
    ) {
        HttpStatus httpStatus = HttpStatus.resolve(statusCode.value());
        String status = httpStatus == null ? "HTTP_ERROR" : httpStatus.name();
        String message = httpStatus == null ? "HTTP error" : httpStatus.getReasonPhrase();
        if (statusCode.value() == HttpStatus.BAD_REQUEST.value()) {
            status = "INVALID_REQUEST";
            message = switch (exception) {
                case MethodArgumentNotValidException validation -> validation.getBindingResult().getFieldErrors().stream()
                        .findFirst()
                        .map(error -> error.getDefaultMessage())
                        .orElse("Invalid request");
                case HttpMessageNotReadableException ignored -> "Request body is missing or invalid";
                case MethodArgumentTypeMismatchException mismatch -> "Invalid value for '" + mismatch.getName() + "'";
                default -> "Invalid request";
            };
        }
        return super.handleExceptionInternal(
                exception, Map.of("status", status, "message", message), headers, statusCode, request);
    }
}
