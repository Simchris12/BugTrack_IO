package com.bugtrackio.dto.bug;

import com.bugtrackio.model.BugStatus;
import jakarta.validation.constraints.NotNull;

//Payload for transitioning a bug to a new lifecycle status.
public record UpdateBugStatusRequest(
        @NotNull(message = "Target status is required.")
        BugStatus status
) {
}