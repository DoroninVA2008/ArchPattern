package com.example.statemachine;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import java.time.Instant;
import java.util.List;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.http.HttpMethod.*;
import static org.springframework.http.HttpStatus.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class StateMachineApiTest {

    private static final String SESSIONS = "/api/sessions";
    private static final String SCHEMAS = "/api/admin/schemas";
    private static final String LATEST = SCHEMAS + "/latest";
    private static final String VITE_ORIGIN = "http://localhost:5173";

    private static final String NEW_SCHEMA = """
            {
              "id": "next-machine",
              "initialState": "ready",
              "states": [
                {"id": "ready", "transitions": [
                  {"event": "stay", "target": "ready"},
                  {"event": "go", "target": "running"}
                ]},
                {"id": "running", "transitions": [
                  {"event": "back", "target": "ready"},
                  {"event": "finish", "target": "end"}
                ]},
                {"id": "end"}
              ]
            }
            """;

    @Autowired
    private TestRestTemplate http;

    @Test
    void runsTheUserAndAdminWorkflowOverHttp() {
        JsonNode first = request(POST, SESSIONS, null, OK);
        JsonNode second = request(POST, SESSIONS, null, OK);
        String firstId = first.path("sessionId").asText();
        String firstPath = SESSIONS + "/" + firstId;
        String secondPath = SESSIONS + "/" + second.path("sessionId").asText();
        assertNotEquals(first, second);
        assertEquals("start", first.path("currentState").asText());
        assertEquals("begin", first.at("/availableTransitions/0/event").asText());
        assertEquals("process", first.at("/availableTransitions/0/target").asText());
        assertEquals(first, request(GET, firstPath, null, OK));

        JsonNode illegal = request(POST, firstPath + "/events", """
                {"event":"finish"}
                """, CONFLICT);
        assertEquals("Illegal", illegal.path("status").asText());
        assertEquals("finish", illegal.path("event").asText());
        assertEquals(first.path("currentState"), illegal.path("currentState"));
        assertEquals(first.path("availableEvents"), illegal.path("availableEvents"));
        assertEquals(first, request(GET, firstPath, null, OK));

        JsonNode result = request(POST, firstPath + "/events", """
                {"event":"begin"}
                """, OK);
        assertEquals("SUCCESS", result.path("status").asText());
        JsonNode moved = result.path("machine");
        assertEquals("process", moved.path("currentState").asText());
        assertEquals("finish", moved.at("/availableTransitions/0/event").asText());
        assertEquals("end", moved.at("/availableTransitions/0/target").asText());
        assertEquals(moved, request(GET, firstPath, null, OK));
        assertEquals(second, request(GET, secondPath, null, OK));

        long oldVersion = first.path("schemaVersion").asLong();
        assertEquals("INVALID_SCHEMA", request(POST, SCHEMAS, "{", BAD_REQUEST).path("status").asText());
        Instant beforePublish = Instant.now();
        JsonNode publication = request(POST, SCHEMAS, NEW_SCHEMA, OK);
        Instant afterPublish = Instant.now();
        long newVersion = publication.path("version").asLong();
        assertEquals(oldVersion + 1, newVersion);
        assertEquals("next-machine", publication.path("machineId").asText());
        Instant uploadedAt = Instant.parse(publication.path("uploadedAt").asText());
        assertFalse(uploadedAt.isBefore(beforePublish));
        assertFalse(uploadedAt.isAfter(afterPublish));
        JsonNode latest = request(GET, LATEST, null, OK);
        assertEquals(publication.path("version"), latest.path("version"));
        assertEquals(publication.path("uploadedAt"), latest.path("uploadedAt"));

        JsonNode oldSchema = request(GET, SCHEMAS + "/" + oldVersion, null, OK);
        assertEquals(oldVersion, oldSchema.path("version").asLong());
        assertEquals("demo-machine", oldSchema.at("/definition/id").asText());
        assertEquals("start", oldSchema.at("/definition/initialState").asText());
        assertEquals("process", oldSchema.at("/definition/states/0/transitions/0/target").asText());
        JsonNode newSchema = request(GET, SCHEMAS + "/" + newVersion, null, OK);
        assertEquals(newVersion, newSchema.path("version").asLong());
        assertEquals(publication.path("uploadedAt"), newSchema.path("uploadedAt"));
        assertEquals("next-machine", newSchema.at("/definition/id").asText());
        assertEquals("ready", newSchema.at("/definition/initialState").asText());
        assertEquals(3, newSchema.at("/definition/states").size());
        assertEquals("go", newSchema.at("/definition/states/0/transitions/1/event").asText());
        assertEquals("running", newSchema.at("/definition/states/0/transitions/1/target").asText());
        assertTrue(newSchema.at("/definition/states/2/transitions").isEmpty());
        assertFalse(newSchema.has("prototype"));
        assertEquals("NOT_FOUND", request(GET, SCHEMAS + "/" + (newVersion + 1), null, NOT_FOUND)
                .path("status").asText());
        assertEquals("INVALID_REQUEST", request(GET, SCHEMAS + "/abc", null, BAD_REQUEST)
                .path("status").asText());

        assertEquals(moved, request(GET, firstPath, null, OK));
        JsonNode ended = request(POST, firstPath + "/events", """
                {"event":"finish"}
                """, OK).path("machine");
        assertEquals("end", ended.path("currentState").asText());
        assertTrue(ended.path("availableTransitions").isArray());
        assertTrue(ended.path("availableTransitions").isEmpty());
        JsonNode fresh = request(POST, SESSIONS, null, OK);
        assertEquals(newVersion, fresh.path("schemaVersion").asLong());
        assertEquals("ready", fresh.path("currentState").asText());

        JsonNode reloaded = request(POST, firstPath + "/reload", null, OK);
        assertEquals(firstId, reloaded.path("sessionId").asText());
        assertEquals(newVersion, reloaded.path("schemaVersion").asLong());
        assertEquals("ready", reloaded.path("currentState").asText());
        assertEquals("stay", reloaded.at("/availableEvents/0").asText());
        assertEquals("stay", reloaded.at("/availableTransitions/0/event").asText());
        assertEquals("ready", reloaded.at("/availableTransitions/0/target").asText());
        assertEquals(reloaded, request(GET, firstPath, null, OK));
        assertEquals("ready", request(POST, firstPath + "/events", """
                {"event":"stay"}
                """, OK).at("/machine/currentState").asText());
        assertEquals("running", request(POST, firstPath + "/events", """
                {"event":"go"}
                """, OK).at("/machine/currentState").asText());
        assertEquals("ready", request(POST, firstPath + "/events", """
                {"event":"back"}
                """, OK).at("/machine/currentState").asText());
        assertEquals(second, request(GET, secondPath, null, OK));
        assertEquals("NOT_FOUND", request(POST, SESSIONS + "/missing/reload", null, NOT_FOUND)
                .path("status").asText());
        request(GET, SESSIONS + "/missing", null, NOT_FOUND);
    }

    @ParameterizedTest
    @MethodSource("invalidSchemas")
    void rejectsInvalidSchemasWithoutPublishing(String schema) {
        JsonNode before = request(GET, LATEST, null, OK);
        JsonNode error = request(POST, SCHEMAS, schema, BAD_REQUEST);
        assertEquals("INVALID_SCHEMA", error.path("status").asText());
        assertFalse(error.path("message").asText().isBlank());
        assertEquals(before, request(GET, LATEST, null, OK));
    }

    static Stream<String> invalidSchemas() {
        return Stream.of(
                "{",
                "null",
                "[]",
                NEW_SCHEMA.replace("\"id\": \"next-machine\",", ""),
                NEW_SCHEMA.replace("\"initialState\": \"ready\",", ""),
                "{\"id\":\"machine\",\"initialState\":\"ready\"}",
                "{\"id\":\"machine\",\"initialState\":\"ready\",\"states\":[]}",
                NEW_SCHEMA.replace("\"id\": \"next-machine\"", "\"id\": \" \""),
                NEW_SCHEMA.replace("\"id\": \"ready\"", "\"id\": \"\""),
                NEW_SCHEMA.replace("\"event\": \"go\"", "\"event\": \" \""),
                NEW_SCHEMA.replace("\"target\": \"running\"", "\"target\": \"\""),
                NEW_SCHEMA.replace("\"id\": \"end\"", "\"id\": \"ready\""),
                NEW_SCHEMA.replace("\"event\": \"go\"", "\"event\": \"stay\""),
                NEW_SCHEMA.replace("\"initialState\": \"ready\"", "\"initialState\": \"missing\""),
                NEW_SCHEMA.replace("\"target\": \"running\"", "\"target\": \"missing\""),
                NEW_SCHEMA.replace("\"id\": \"next-machine\"", "\"id\": 12"),
                NEW_SCHEMA.replace("\"event\": \"go\"", "\"event\": true"),
                NEW_SCHEMA.replace("\"target\": \"running\"", "\"target\": 1.5"),
                "{\"id\":\"machine\",\"initialState\":\"ready\",\"states\":{}}",
                "{\"id\":\"machine\",\"initialState\":\"ready\",\"states\":[null]}",
                "{\"id\":\"machine\",\"initialState\":\"ready\",\"states\":[{\"id\":\"ready\",\"transitions\":[null]}]}",
                NEW_SCHEMA.replace("\"transitions\"", "\"transitons\""),
                NEW_SCHEMA.replace("\"initialState\":", "\"initial\":"),
                NEW_SCHEMA.replace("\"target\":", "\"destination\":"),
                NEW_SCHEMA.replace("\"id\": \"next-machine\"", "\"id\": \"other\", \"id\": \"next-machine\""),
                NEW_SCHEMA + "{}"
        );
    }

    @Test
    void preservesErrorShapeForInvalidRequests() {
        JsonNode session = request(POST, SESSIONS, null, OK);
        String eventPath = SESSIONS + "/" + session.path("sessionId").asText() + "/events";
        for (String body : List.of("{}", "{", "{\"event\":\" \"}")) {
            JsonNode error = request(POST, eventPath, body, BAD_REQUEST);
            assertEquals("INVALID_REQUEST", error.path("status").asText());
            assertFalse(error.path("message").asText().isBlank());
        }
        assertEquals("INVALID_REQUEST", request(POST, eventPath, null, BAD_REQUEST).path("status").asText());
        assertEquals("INVALID_REQUEST", request(POST, SCHEMAS, "", BAD_REQUEST).path("status").asText());

        HttpHeaders headers = jsonHeaders();
        headers.setContentType(MediaType.TEXT_PLAIN);
        ResponseEntity<JsonNode> unsupported = http.exchange(SCHEMAS, POST, new HttpEntity<>("{}", headers), JsonNode.class);
        assertEquals(UNSUPPORTED_MEDIA_TYPE, unsupported.getStatusCode());
        assertEquals("UNSUPPORTED_MEDIA_TYPE", unsupported.getBody().path("status").asText());
    }

    @Test
    void acceptsVitePreflightAndCrossOriginRequests() {
        HttpHeaders headers = new HttpHeaders();
        headers.setOrigin(VITE_ORIGIN);
        headers.setAccessControlRequestMethod(POST);
        headers.setAccessControlRequestHeaders(List.of("Content-Type"));
        for (String path : List.of(SESSIONS + "/example/events", SCHEMAS)) {
            ResponseEntity<String> allowed = http.exchange(path, OPTIONS, new HttpEntity<>(headers), String.class);
            assertEquals(OK, allowed.getStatusCode());
            assertEquals(VITE_ORIGIN, allowed.getHeaders().getAccessControlAllowOrigin());
            assertTrue(allowed.getHeaders().getAccessControlAllowMethods().contains(POST));
        }

        HttpHeaders actualHeaders = jsonHeaders();
        actualHeaders.setOrigin(VITE_ORIGIN);
        ResponseEntity<JsonNode> session = http.exchange(SESSIONS, POST, new HttpEntity<>(actualHeaders), JsonNode.class);
        assertEquals(OK, session.getStatusCode());
        assertEquals(VITE_ORIGIN, session.getHeaders().getAccessControlAllowOrigin());
        ResponseEntity<JsonNode> admin = http.exchange(LATEST, GET, new HttpEntity<>(actualHeaders), JsonNode.class);
        assertEquals(OK, admin.getStatusCode());
        assertEquals(VITE_ORIGIN, admin.getHeaders().getAccessControlAllowOrigin());
        String eventPath = SESSIONS + "/" + session.getBody().path("sessionId").asText() + "/events";
        actualHeaders.setContentType(MediaType.APPLICATION_JSON);
        ResponseEntity<JsonNode> error = http.exchange(eventPath, POST,
                new HttpEntity<>("{\"event\":\"unknown\"}", actualHeaders), JsonNode.class);
        assertEquals(CONFLICT, error.getStatusCode());
        assertEquals("Illegal", error.getBody().path("status").asText());
        assertEquals(VITE_ORIGIN, error.getHeaders().getAccessControlAllowOrigin());

        headers.setOrigin("http://localhost:5174");
        ResponseEntity<String> denied = http.exchange(SCHEMAS, OPTIONS, new HttpEntity<>(headers), String.class);
        assertEquals(FORBIDDEN, denied.getStatusCode());
        assertNull(denied.getHeaders().getAccessControlAllowOrigin());
    }

    private JsonNode request(HttpMethod method, String path, String body, HttpStatus expected) {
        HttpHeaders headers = jsonHeaders();
        if (body != null) {
            headers.setContentType(MediaType.APPLICATION_JSON);
        }
        ResponseEntity<JsonNode> response = http.exchange(path, method, new HttpEntity<>(body, headers), JsonNode.class);
        assertEquals(expected, response.getStatusCode(), () -> method + " " + path + ": " + response.getBody());
        assertNotNull(response.getBody());
        return response.getBody();
    }

    private HttpHeaders jsonHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));
        return headers;
    }
}
