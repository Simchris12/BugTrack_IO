package com.bugtrackio.event;

import com.bugtrackio.model.BugStatus;

//Immutable domain event published when a bug transitions to a new lifecycle status.
public record BugStatusChangedEvent(
        Long bugId,
        Long reporterId,
        BugStatus previousStatus,
        BugStatus newStatus
) {
}