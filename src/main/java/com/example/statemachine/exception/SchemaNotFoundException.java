package com.example.statemachine.exception;

public class SchemaNotFoundException extends RuntimeException {

    public SchemaNotFoundException(long version) {
        super("Schema version not found: " + version);
    }
}
