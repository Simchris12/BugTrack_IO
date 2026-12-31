package com.bugtrackio.exception;

import com.bugtrackio.model.BugStatus;

//Thrown when an operation attempts an illegal bug lifecycle transition.
public class InvalidBugStateTransitionException extends RuntimeException {

    private final BugStatus currentStatus;
    private final BugStatus targetStatus;

    public InvalidBugStateTransitionException(BugStatus currentStatus, BugStatus targetStatus) {
        super("Invalid bug status transition from %s to %s.".formatted(currentStatus, targetStatus));
        this.currentStatus = currentStatus;
        this.targetStatus = targetStatus;
    }

    public BugStatus getCurrentStatus() {
        return currentStatus;
    }

    public BugStatus getTargetStatus() {
        return targetStatus;
    }
}