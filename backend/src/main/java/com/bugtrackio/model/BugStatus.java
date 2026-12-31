package com.bugtrackio.model;

import com.bugtrackio.exception.InvalidBugStateTransitionException;

import java.util.Set;

//Encapsulates the lifecycle states of a bug and enforces valid state transitions.
public enum BugStatus {
    OPEN,
    IN_PROGRESS,
    RESOLVED,
    CLOSED;

    //Returns the immutable set of states reachable from the current state.
    //return allowed target statuses
    public Set<BugStatus> allowedTransitions() {
        return switch (this) {
            case OPEN -> Set.of(IN_PROGRESS, CLOSED);
            case IN_PROGRESS -> Set.of(RESOLVED, OPEN);
            case RESOLVED -> Set.of(CLOSED, IN_PROGRESS);
            case CLOSED -> Set.of();
        };
    }

    //Checks whether transitioning to the given target status is allowed.
    //param target the desired next status
    //return true if the transition is valid, false otherwise
    public boolean canTransitionTo(BugStatus target) {
        return target != null && allowedTransitions().contains(target);
    }

    //Validates a transition and throws an exception if it violates lifecycle rules.
    //param target the desired next status
    //throws InvalidBugStateTransitionException if the transition is not permitted
    public void validateTransitionTo(BugStatus target) {
        if (!canTransitionTo(target)) {
            throw new InvalidBugStateTransitionException(this, target);
        }
    }
}