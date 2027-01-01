package com.bugtrackio.mapper;

import com.bugtrackio.dto.bug.BugResponse;
import com.bugtrackio.model.Bug;
import com.bugtrackio.model.User;
import org.springframework.stereotype.Component;

//Maps {@link Bug} domain entities to API response DTOs.
@Component
public class BugMapper {

    public BugResponse toResponse(Bug bug) {
        User assignee = bug.getAssignee();

        return new BugResponse(
                bug.getId(),
                bug.getTitle(),
                bug.getDescription(),
                bug.getSeverity(),
                bug.getStatus(),
                bug.getProject().getId(),
                bug.getProject().getCode(),
                bug.getProject().getName(),
                bug.getReporter().getId(),
                bug.getReporter().getName(),
                assignee != null ? assignee.getId() : null,
                assignee != null ? assignee.getName() : null,
                bug.getCreatedAt(),
                bug.getUpdatedAt()
        );
    }
}