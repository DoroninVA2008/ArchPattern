package com.example.statemachine.service;

import com.example.statemachine.exception.SchemaValidationException;
import com.example.statemachine.model.SchemaVersion;
import com.example.statemachine.model.StateMachineDefinition;
import com.example.statemachine.repository.SchemaRepository;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.ObjectReader;
import com.fasterxml.jackson.databind.cfg.CoercionAction;
import com.fasterxml.jackson.databind.cfg.CoercionInputShape;
import com.fasterxml.jackson.databind.type.LogicalType;
import org.springframework.stereotype.Service;

@Service
public class SchemaService {

    private final ObjectReader schemaReader;
    private final SchemaValidator validator;
    private final SchemaRepository repository;

    public SchemaService(
            ObjectMapper objectMapper,
            SchemaValidator validator,
            SchemaRepository repository
    ) {
        ObjectMapper schemaMapper = objectMapper.copy();
        schemaMapper.coercionConfigFor(LogicalType.Textual)
                .setCoercion(CoercionInputShape.Integer, CoercionAction.Fail)
                .setCoercion(CoercionInputShape.Float, CoercionAction.Fail)
                .setCoercion(CoercionInputShape.Boolean, CoercionAction.Fail);
        this.schemaReader = schemaMapper.readerFor(StateMachineDefinition.class)
                .with(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                .with(DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
                .with(JsonParser.Feature.STRICT_DUPLICATE_DETECTION);
        this.validator = validator;
        this.repository = repository;
    }

    public SchemaVersion upload(String json) {
        final StateMachineDefinition definition;
        try {
            definition = schemaReader.readValue(json);
        } catch (JsonProcessingException exception) {
            throw new SchemaValidationException("Invalid JSON: " + exception.getOriginalMessage());
        }

        validator.validate(definition);
        return repository.publish(definition);
    }

    public SchemaVersion getLatest() {
        return repository.getLatest();
    }

    public SchemaVersion getVersion(long version) {
        return repository.getVersion(version);
    }
}
