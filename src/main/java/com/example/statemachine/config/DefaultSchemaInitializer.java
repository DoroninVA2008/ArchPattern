package com.example.statemachine.config;

import com.example.statemachine.service.SchemaService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

@Component
public class DefaultSchemaInitializer implements CommandLineRunner {

    private final SchemaService schemaService;

    public DefaultSchemaInitializer(SchemaService schemaService) {
        this.schemaService = schemaService;
    }

    @Override
    public void run(String... args) throws Exception {
        ClassPathResource resource = new ClassPathResource("default-machine.json");
        String json = new String(resource.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        schemaService.upload(json);
    }
}
