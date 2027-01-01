package com.bugtrackio.dto.bug;

import jakarta.validation.constraints.NotNull;

//Payload for assigning a bug to a developer.
public record AssignBugRequest(
        @NotNull(message = "Assignee ID is required.")
        Long assigneeId
) {
}