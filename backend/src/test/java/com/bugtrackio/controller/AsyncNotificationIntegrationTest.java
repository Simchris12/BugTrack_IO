package com.bugtrackio.controller;

import com.bugtrackio.model.Bug;
import com.bugtrackio.model.Project;
import com.bugtrackio.model.Role;
import com.bugtrackio.model.Severity;
import com.bugtrackio.model.User;
import com.bugtrackio.repository.BugRepository;
import com.bugtrackio.repository.CommentRepository;
import com.bugtrackio.repository.NotificationRepository;
import com.bugtrackio.repository.ProjectRepository;
import com.bugtrackio.repository.UserRepository;
import com.bugtrackio.security.CustomUserDetails;
import com.bugtrackio.security.JwtService;
import com.bugtrackio.service.EmailSender;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

//Integration tests verifying asynchronous AFTER_COMMIT observers, thread pool execution,
//fault isolation, and notification API endpoints.
@SpringBootTest
@ActiveProfiles("test")
class AsyncNotificationIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private BugRepository bugRepository;

    @Autowired
    private CommentRepository commentRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @MockitoSpyBean
    private EmailSender emailSender;

    private MockMvc mockMvc;

    private User tester;
    private User developer;
    private String testerBearer;
    private String developerBearer;
    private Bug bug;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();

        tester = userRepository.save(
                new User("Clara QA", "clara.async@bugtrack.io", passwordEncoder.encode("StrongPassword123!"), Role.TESTER)
        );
        developer = userRepository.save(
                new User("Mateo Dev", "mateo.async@bugtrack.io", passwordEncoder.encode("StrongPassword123!"), Role.DEVELOPER)
        );

        testerBearer = "Bearer " + jwtService.generateToken(new CustomUserDetails(tester));
        developerBearer = "Bearer " + jwtService.generateToken(new CustomUserDetails(developer));

        Project project = projectRepository.save(
                new Project("Async Engine", "ASY", "Project for async observer integration tests")
        );
        bug = bugRepository.save(
                new Bug("Memory spike on export", "Heap grows beyond limit when exporting CSV.", Severity.HIGH, project, tester)
        );
    }

    @AfterEach
    void tearDown() {
        notificationRepository.deleteAll();
        commentRepository.deleteAll();
        bugRepository.deleteAll();
        projectRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void shouldDispatchAsyncNotificationsOnDedicatedPoolAndSupportNotificationApi() throws Exception {
        AtomicReference<String> emailThreadName = new AtomicReference<>();
        doAnswer(invocation -> {
            emailThreadName.set(Thread.currentThread().getName());
            return invocation.callRealMethod();
        }).when(emailSender).send(anyString(), anyString(), anyString());

        String statusPayload = """
                {
                  "status": "IN_PROGRESS"
                }
                """;

        mockMvc.perform(patch("/api/v1/bugs/{id}/status", bug.getId())
                        .header(HttpHeaders.AUTHORIZATION, developerBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(statusPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        await().atMost(Duration.ofSeconds(5)).untilAsserted(() -> {
            assertThat(notificationRepository.countByUserIdAndReadFalse(tester.getId())).isEqualTo(1L);
            assertThat(emailThreadName.get()).isNotNull().startsWith("notif-exec-");
        });

        mockMvc.perform(get("/api/v1/notifications/unread-count")
                        .header(HttpHeaders.AUTHORIZATION, testerBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1));

        String listResponse = mockMvc.perform(get("/api/v1/notifications")
                        .header(HttpHeaders.AUTHORIZATION, testerBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].read").value(false))
                .andExpect(jsonPath("$.content[0].bugId").value(bug.getId()))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long notificationId = ((Number) JsonPath.read(listResponse, "$.content[0].id")).longValue();

        // IDOR check: another user cannot mark the reporter's notification as read
        mockMvc.perform(patch("/api/v1/notifications/{id}/read", notificationId)
                        .header(HttpHeaders.AUTHORIZATION, developerBearer))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));

        mockMvc.perform(patch("/api/v1/notifications/{id}/read", notificationId)
                        .header(HttpHeaders.AUTHORIZATION, testerBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));

        mockMvc.perform(get("/api/v1/notifications/unread-count")
                        .header(HttpHeaders.AUTHORIZATION, testerBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));
    }

    @Test
    void shouldNotDispatchNotificationsWhenStatusTransitionFails() throws Exception {
        String invalidPayload = """
                {
                  "status": "RESOLVED"
                }
                """;

        mockMvc.perform(patch("/api/v1/bugs/{id}/status", bug.getId())
                        .header(HttpHeaders.AUTHORIZATION, developerBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidPayload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));

        await().during(Duration.ofMillis(400)).atMost(Duration.ofSeconds(1)).untilAsserted(() -> {
            assertThat(notificationRepository.countByUserIdAndReadFalse(tester.getId())).isZero();
            verify(emailSender, never()).send(anyString(), anyString(), anyString());
        });
    }

    @Test
    void shouldIsolateEmailFailureAndStillPersistInAppNotification() throws Exception {
        doThrow(new RuntimeException("Simulated SMTP server timeout"))
                .when(emailSender).send(anyString(), anyString(), anyString());

        String statusPayload = """
                {
                  "status": "IN_PROGRESS"
                }
                """;

        mockMvc.perform(patch("/api/v1/bugs/{id}/status", bug.getId())
                        .header(HttpHeaders.AUTHORIZATION, developerBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(statusPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        await().atMost(Duration.ofSeconds(5)).untilAsserted(() -> {
            verify(emailSender).send(eq(tester.getEmail()), contains("IN_PROGRESS"), anyString());
            assertThat(notificationRepository.countByUserIdAndReadFalse(tester.getId())).isEqualTo(1L);
        });
    }
}
