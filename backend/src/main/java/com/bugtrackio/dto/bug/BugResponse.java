package com.bugtrackio.dto.bug;

import com.bugtrackio.model.BugStatus;
import com.bugtrackio.model.Severity;

import java.time.Instant;

//Public API representation of a reported bug with project, reporter, and assignee summaries.
public record BugResponse(
        Long id,
        String title,
        String description,
        Severity severity,
        BugStatus status,
        Long projectId,
        String projectCode,
        String projectName,
        Long reporterId,
        String reporterName,
        Long assigneeId,
        String assigneeName,
        Instant createdAt,
        Instant updatedAt
) {
}