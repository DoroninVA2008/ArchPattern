package com.example.statemachine.controller;

import com.example.statemachine.model.SchemaUploadResponse;
import com.example.statemachine.model.SchemaVersion;
import com.example.statemachine.service.SchemaService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/schemas")
public class AdminController {

    private final SchemaService schemaService;

    public AdminController(SchemaService schemaService) {
        this.schemaService = schemaService;
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public SchemaUploadResponse upload(@RequestBody String json) {
        return metadata(schemaService.upload(json), "Schema uploaded successfully");
    }

    @GetMapping("/latest")
    public SchemaUploadResponse latest() {
        return metadata(schemaService.getLatest(), "Latest schema");
    }

    @GetMapping("/{version}")
    public SchemaVersion getVersion(@PathVariable long version) {
        return schemaService.getVersion(version);
    }

    private SchemaUploadResponse metadata(SchemaVersion schema, String message) {
        return new SchemaUploadResponse(
                schema.version(),
                schema.definition().id(),
                schema.uploadedAt(),
                message
        );
    }
}
