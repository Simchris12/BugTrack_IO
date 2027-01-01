package com.bugtrackio.controller;

import com.bugtrackio.dto.bug.AssignBugRequest;
import com.bugtrackio.dto.bug.BugResponse;
import com.bugtrackio.dto.bug.CreateBugRequest;
import com.bugtrackio.dto.bug.UpdateBugStatusRequest;
import com.bugtrackio.model.BugStatus;
import com.bugtrackio.model.Severity;
import com.bugtrackio.security.CustomUserDetails;
import com.bugtrackio.service.BugService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

//REST endpoints for reporting, filtering, assigning, and updating bug lifecycle status.
@RestController
@RequestMapping("/api/v1/bugs")
public class BugController {

    private final BugService bugService;

    public BugController(BugService bugService) {
        this.bugService = bugService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('TESTER', 'ADMIN')")
    public ResponseEntity<BugResponse> create(
            @Valid @RequestBody CreateBugRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        BugResponse created = bugService.create(request, currentUser.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public Page<BugResponse> findAll(
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) BugStatus status,
            @RequestParam(required = false) Severity severity,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return bugService.findAll(projectId, status, severity, pageable);
    }

    @GetMapping("/{id}")
    public ResponseEntity<BugResponse> findById(@PathVariable Long id) {
        return ResponseEntity.ok(bugService.findById(id));
    }

    @PatchMapping("/{id}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<BugResponse> assign(
            @PathVariable Long id,
            @Valid @RequestBody AssignBugRequest request
    ) {
        return ResponseEntity.ok(bugService.assign(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('DEVELOPER', 'ADMIN')")
    public ResponseEntity<BugResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateBugStatusRequest request
    ) {
        return ResponseEntity.ok(bugService.updateStatus(id, request));
    }
}