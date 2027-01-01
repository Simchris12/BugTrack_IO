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
import com.bugtrackio.repository.BugSpecifications;
import com.bugtrackio.repository.ProjectRepository;
import com.bugtrackio.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

//Handles business workflows for reporting, querying, assigning, and transitioning bugs.
@Service
public class BugService {

    private static final int MAX_PAGE_SIZE = 50;

    private final BugRepository bugRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final BugMapper bugMapper;
    private final ApplicationEventPublisher eventPublisher;

    public BugService(
            BugRepository bugRepository,
            ProjectRepository projectRepository,
            UserRepository userRepository,
            BugMapper bugMapper,
            ApplicationEventPublisher eventPublisher
    ) {
        this.bugRepository = bugRepository;
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.bugMapper = bugMapper;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public BugResponse create(CreateBugRequest request, Long reporterId) {
        Project project = projectRepository.findById(request.projectId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Project not found with id: " + request.projectId()
                ));

        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Reporter user not found with id: " + reporterId
                ));

        Bug bug = new Bug(
                request.title().trim(),
                request.description().trim(),
                request.severity(),
                project,
                reporter
        );

        Bug savedBug = bugRepository.save(bug);
        return bugMapper.toResponse(savedBug);
    }

    @Transactional(readOnly = true)
    public Page<BugResponse> findAll(
            Long projectId,
            BugStatus status,
            Severity severity,
            Pageable pageable
    ) {
        Pageable safePageable = sanitizePageable(pageable);
        Specification<Bug> spec = BugSpecifications.withFilters(projectId, status, severity);
        return bugRepository.findAll(spec, safePageable).map(bugMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public BugResponse findById(Long id) {
        Bug bug = findBugWithDetailsOrThrow(id);
        return bugMapper.toResponse(bug);
    }

    @Transactional
    public BugResponse assign(Long bugId, AssignBugRequest request) {
        Bug bug = findBugWithDetailsOrThrow(bugId);
        User assignee = userRepository.findById(request.assigneeId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "User not found with id: " + request.assigneeId()
                ));

        if (assignee.getRole() != Role.DEVELOPER) {
            throw new IllegalArgumentException(
                    "Bugs can only be assigned to users with DEVELOPER role."
            );
        }

        bug.assignTo(assignee);
        Bug savedBug = bugRepository.save(bug);
        return bugMapper.toResponse(savedBug);
    }

    @Transactional
    public BugResponse updateStatus(Long bugId, UpdateBugStatusRequest request) {
        Bug bug = findBugWithDetailsOrThrow(bugId);
        BugStatus previousStatus = bug.getStatus();

        bug.changeStatus(request.status());
        Bug savedBug = bugRepository.save(bug);

        eventPublisher.publishEvent(new BugStatusChangedEvent(
                savedBug.getId(),
                savedBug.getReporter().getId(),
                previousStatus,
                savedBug.getStatus()
        ));

        return bugMapper.toResponse(savedBug);
    }

    private Bug findBugWithDetailsOrThrow(Long bugId) {
        return bugRepository.findWithDetailsById(bugId)
                .orElseThrow(() -> new ResourceNotFoundException("Bug not found with id: " + bugId));
    }

    private Pageable sanitizePageable(Pageable pageable) {
        int pageSize = Math.min(pageable.getPageSize(), MAX_PAGE_SIZE);
        return PageRequest.of(pageable.getPageNumber(), pageSize, pageable.getSort());
    }
}
