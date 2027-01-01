package com.bugtrackio.service;

import com.bugtrackio.dto.bug.AssignBugRequest;
import com.bugtrackio.dto.bug.BugResponse;
import com.bugtrackio.dto.bug.CreateBugRequest;
import com.bugtrackio.dto.bug.UpdateBugStatusRequest;
import com.bugtrackio.event.BugStatusChangedEvent;
import com.bugtrackio.exception.ResourceNotFoundException;
import com.bugtrackio.mapper.BugMapper;
import com.bugtrackio.model.Bug;
import com.bugtrackio.model.BugStatus;
import com.bugtrackio.model.Project;
import com.bugtrackio.model.Role;
import com.bugtrackio.model.Severity;
import com.bugtrackio.model.User;
import com.bugtrackio.repository.BugRepository;
import com.bugtrackio.repository.ProjectRepository;
import com.bugtrackio.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

//Isolated unit tests for {@link BugService} business rules using Mockito.
@ExtendWith(MockitoExtension.class)
class BugServiceTest {

    @Mock
    private BugRepository bugRepository;

    @Mock
    private ProjectRepository projectRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private BugService bugService;

    private Project project;
    private User tester;
    private User developer;
    private Bug bug;

    @BeforeEach
    void setUp() {
        bugService = new BugService(
                bugRepository,
                projectRepository,
                userRepository,
                new BugMapper(),
                eventPublisher
        );

        project = new Project("BugTrack Core", "BTK", "Core backend platform");
        ReflectionTestUtils.setField(project, "id", 10L);

        tester = new User("Ana QA", "ana@bugtrack.io", "encoded-pass", Role.TESTER);
        ReflectionTestUtils.setField(tester, "id", 20L);

        developer = new User("Diego Dev", "diego@bugtrack.io", "encoded-pass", Role.DEVELOPER);
        ReflectionTestUtils.setField(developer, "id", 30L);

        bug = new Bug("Login timeout", "JWT login hangs under load", Severity.CRITICAL, project, tester);
        ReflectionTestUtils.setField(bug, "id", 100L);
    }

    @Test
    void createShouldTrimFieldsAndPersistBug() {
        CreateBugRequest request = new CreateBugRequest(
                "  Crash on upload  ",
                "  Fails when file exceeds 5MB  ",
                Severity.HIGH,
                10L
        );

        when(projectRepository.findById(10L)).thenReturn(Optional.of(project));
        when(userRepository.findById(20L)).thenReturn(Optional.of(tester));
        when(bugRepository.save(any(Bug.class))).thenAnswer(invocation -> {
            Bug saved = invocation.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 101L);
            return saved;
        });

        BugResponse response = bugService.create(request, 20L);

        assertThat(response.id()).isEqualTo(101L);
        assertThat(response.title()).isEqualTo("Crash on upload");
        assertThat(response.description()).isEqualTo("Fails when file exceeds 5MB");
        assertThat(response.status()).isEqualTo(BugStatus.OPEN);
        assertThat(response.reporterId()).isEqualTo(20L);
        assertThat(response.assigneeId()).isNull();
    }

    @Test
    void createShouldThrowNotFoundWhenProjectDoesNotExist() {
        CreateBugRequest request = new CreateBugRequest(
                "Missing project bug",
                "Description",
                Severity.LOW,
                999L
        );

        when(projectRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> bugService.create(request, 20L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("999");

        verify(bugRepository, never()).save(any());
    }

    @Test
    void assignShouldRejectNonDeveloperAssignee() {
        when(bugRepository.findWithDetailsById(100L)).thenReturn(Optional.of(bug));
        when(userRepository.findById(20L)).thenReturn(Optional.of(tester));

        assertThatThrownBy(() -> bugService.assign(100L, new AssignBugRequest(20L)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("DEVELOPER");

        verify(bugRepository, never()).save(any());
    }

    @Test
    void assignShouldAssignBugToDeveloperAndSave() {
        when(bugRepository.findWithDetailsById(100L)).thenReturn(Optional.of(bug));
        when(userRepository.findById(30L)).thenReturn(Optional.of(developer));
        when(bugRepository.save(bug)).thenReturn(bug);

        BugResponse response = bugService.assign(100L, new AssignBugRequest(30L));

        assertThat(response.assigneeId()).isEqualTo(30L);
        assertThat(response.assigneeName()).isEqualTo("Diego Dev");
        verify(bugRepository).save(bug);
    }

    @Test
    void updateStatusShouldSaveAndPublishBugStatusChangedEvent() {
        when(bugRepository.findWithDetailsById(100L)).thenReturn(Optional.of(bug));
        when(bugRepository.save(bug)).thenReturn(bug);

        BugResponse response = bugService.updateStatus(
                100L,
                new UpdateBugStatusRequest(BugStatus.IN_PROGRESS)
        );

        assertThat(response.status()).isEqualTo(BugStatus.IN_PROGRESS);

        ArgumentCaptor<BugStatusChangedEvent> eventCaptor =
                ArgumentCaptor.forClass(BugStatusChangedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());

        BugStatusChangedEvent published = eventCaptor.getValue();
        assertThat(published.bugId()).isEqualTo(100L);
        assertThat(published.reporterId()).isEqualTo(20L);
        assertThat(published.previousStatus()).isEqualTo(BugStatus.OPEN);
        assertThat(published.newStatus()).isEqualTo(BugStatus.IN_PROGRESS);
    }

    @Test
    void updateStatusShouldNotSaveOrPublishEventOnInvalidTransition() {
        when(bugRepository.findWithDetailsById(100L)).thenReturn(Optional.of(bug));

        assertThatThrownBy(() -> bugService.updateStatus(
                100L,
                new UpdateBugStatusRequest(BugStatus.RESOLVED)
        )).isInstanceOf(RuntimeException.class);

        verify(bugRepository, never()).save(any());
        verify(eventPublisher, never()).publishEvent(any());
    }

    @Test
    void findAllShouldCapPageSizeAtFifty() {
        when(bugRepository.findAll(
                ArgumentMatchers.<Specification<Bug>>any(),
                any(Pageable.class)
        )).thenReturn(Page.empty());

        bugService.findAll(10L, BugStatus.OPEN, Severity.CRITICAL, PageRequest.of(0, 200));

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(bugRepository).findAll(
                ArgumentMatchers.<Specification<Bug>>any(),
                pageableCaptor.capture()
        );

        assertThat(pageableCaptor.getValue().getPageSize()).isEqualTo(50);
    }
}
