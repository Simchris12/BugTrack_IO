package com.bugtrackio.controller;

import com.bugtrackio.model.Role;
import com.bugtrackio.model.User;
import com.bugtrackio.repository.UserRepository;
import com.bugtrackio.security.CustomUserDetails;
import com.bugtrackio.security.JwtService;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

//End-to-end integration tests for projects, bugs, comments, RBAC rules, and state transitions.
@SpringBootTest
@ActiveProfiles("test")
@Transactional
class CoreWorkflowIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private MockMvc mockMvc;

    private record AuthenticatedTestUser(User user, String bearerToken) {
    }

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();
    }

    @Test
    void shouldForbidTesterFromCreatingProject() throws Exception {
        AuthenticatedTestUser tester = createUser("Ana QA", "ana.rbac@bugtrack.io", Role.TESTER);

        String projectPayload = """
                {
                  "name": "Mobile Banking",
                  "code": "MOB",
                  "description": "iOS and Android client"
                }
                """;

        mockMvc.perform(post("/api/v1/projects")
                        .header(HttpHeaders.AUTHORIZATION, tester.bearerToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(projectPayload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.error").value("Forbidden"));
    }

    @Test
    void shouldRejectAssigningBugToNonDeveloper() throws Exception {
        AuthenticatedTestUser admin = createUser("Root Admin", "admin.assign@bugtrack.io", Role.ADMIN);
        AuthenticatedTestUser tester = createUser("Sofia QA", "sofia.assign@bugtrack.io", Role.TESTER);

        Long projectId = createProject(admin.bearerToken(), "Payments API", "PAY");
        Long bugId = createBug(tester.bearerToken(), projectId, "Timeout on checkout", "CRITICAL");

        String assignPayload = """
                {
                  "assigneeId": %d
                }
                """.formatted(tester.user().getId());

        mockMvc.perform(patch("/api/v1/bugs/{id}/assign", bugId)
                        .header(HttpHeaders.AUTHORIZATION, admin.bearerToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(assignPayload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void shouldRejectInvalidBugStateTransitionWithConflict() throws Exception {
        AuthenticatedTestUser admin = createUser("Root Admin", "admin.state@bugtrack.io", Role.ADMIN);
        AuthenticatedTestUser tester = createUser("Luis QA", "luis.state@bugtrack.io", Role.TESTER);
        AuthenticatedTestUser developer = createUser("Elena Dev", "elena.state@bugtrack.io", Role.DEVELOPER);

        Long projectId = createProject(admin.bearerToken(), "Core Portal", "CRP");
        Long bugId = createBug(tester.bearerToken(), projectId, "Crash on export", "HIGH");

        String invalidStatusPayload = """
                {
                  "status": "RESOLVED"
                }
                """;

        mockMvc.perform(patch("/api/v1/bugs/{id}/status", bugId)
                        .header(HttpHeaders.AUTHORIZATION, developer.bearerToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidStatusPayload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void shouldExecuteFullBugLifecycleFilteringAndCommentsWorkflow() throws Exception {
        AuthenticatedTestUser admin = createUser("Root Admin", "admin.flow@bugtrack.io", Role.ADMIN);
        AuthenticatedTestUser tester = createUser("Marta QA", "marta.flow@bugtrack.io", Role.TESTER);
        AuthenticatedTestUser developer = createUser("Diego Dev", "diego.flow@bugtrack.io", Role.DEVELOPER);

        Long projectId = createProject(admin.bearerToken(), "BugTrack Core", "btk");
        Long bugId = createBug(tester.bearerToken(), projectId, "JWT expires too early", "CRITICAL");

        String assignPayload = """
                {
                  "assigneeId": %d
                }
                """.formatted(developer.user().getId());

        mockMvc.perform(patch("/api/v1/bugs/{id}/assign", bugId)
                        .header(HttpHeaders.AUTHORIZATION, admin.bearerToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(assignPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assigneeId").value(developer.user().getId()))
                .andExpect(jsonPath("$.assigneeName").value("Diego Dev"));

        String statusPayload = """
                {
                  "status": "IN_PROGRESS"
                }
                """;

        mockMvc.perform(patch("/api/v1/bugs/{id}/status", bugId)
                        .header(HttpHeaders.AUTHORIZATION, developer.bearerToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(statusPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        mockMvc.perform(get("/api/v1/bugs")
                        .header(HttpHeaders.AUTHORIZATION, tester.bearerToken())
                        .param("projectId", String.valueOf(projectId))
                        .param("status", "IN_PROGRESS")
                        .param("severity", "CRITICAL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].id").value(bugId))
                .andExpect(jsonPath("$.content[0].projectCode").value("BTK"))
                .andExpect(jsonPath("$.content[0].reporterName").value("Marta QA"));

        String firstComment = """
                {
                  "content": "Reproduced on Chrome 131 with expired refresh token."
                }
                """;
        String secondComment = """
                {
                  "content": "Investigating JwtService expiration configuration now."
                }
                """;

        mockMvc.perform(post("/api/v1/bugs/{bugId}/comments", bugId)
                        .header(HttpHeaders.AUTHORIZATION, tester.bearerToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(firstComment))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorRole").value("TESTER"));

        mockMvc.perform(post("/api/v1/bugs/{bugId}/comments", bugId)
                        .header(HttpHeaders.AUTHORIZATION, developer.bearerToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(secondComment))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorRole").value("DEVELOPER"));

        mockMvc.perform(get("/api/v1/bugs/{bugId}/comments", bugId)
                        .header(HttpHeaders.AUTHORIZATION, admin.bearerToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].authorName").value("Marta QA"))
                .andExpect(jsonPath("$.content[1].authorName").value("Diego Dev"));
    }

    @Test
    void shouldReturnNotFoundWhenListingCommentsForMissingBug() throws Exception {
        AuthenticatedTestUser tester = createUser("Nora QA", "nora.missing@bugtrack.io", Role.TESTER);

        mockMvc.perform(get("/api/v1/bugs/{bugId}/comments", 999999L)
                        .header(HttpHeaders.AUTHORIZATION, tester.bearerToken()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    private AuthenticatedTestUser createUser(String name, String email, Role role) {
        User saved = userRepository.save(
                new User(name, email, passwordEncoder.encode("StrongPassword123!"), role)
        );
        String token = jwtService.generateToken(new CustomUserDetails(saved));
        return new AuthenticatedTestUser(saved, "Bearer " + token);
    }

    private Long createProject(String bearerToken, String name, String code) throws Exception {
        String payload = """
                {
                  "name": "%s",
                  "code": "%s",
                  "description": "Integration test project"
                }
                """.formatted(name, code);

        String response = mockMvc.perform(post("/api/v1/projects")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();

        return ((Number) JsonPath.read(response, "$.id")).longValue();
    }

    private Long createBug(String bearerToken, Long projectId, String title, String severity) throws Exception {
        String payload = """
                {
                  "title": "%s",
                  "description": "Detailed reproduction steps for integration test.",
                  "severity": "%s",
                  "projectId": %d
                }
                """.formatted(title, severity, projectId);

        String response = mockMvc.perform(post("/api/v1/bugs")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();

        return ((Number) JsonPath.read(response, "$.id")).longValue();
    }
}