package com.bugtrackio.model;

import com.bugtrackio.exception.InvalidBugStateTransitionException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

//Unit tests verifying all 16 lifecycle transitions of {@link BugStatus}
//and domain enforcement in {@link Bug#changeStatus(BugStatus)}.
class BugStatusTest {

    @ParameterizedTest(name = "{0} -> {1} should be allowed={2}")
    @CsvSource({
            "OPEN,        OPEN,        false",
            "OPEN,        IN_PROGRESS, true",
            "OPEN,        RESOLVED,    false",
            "OPEN,        CLOSED,      true",

            "IN_PROGRESS, OPEN,        true",
            "IN_PROGRESS, IN_PROGRESS, false",
            "IN_PROGRESS, RESOLVED,    true",
            "IN_PROGRESS, CLOSED,      false",

            "RESOLVED,    OPEN,        false",
            "RESOLVED,    IN_PROGRESS, true",
            "RESOLVED,    RESOLVED,    false",
            "RESOLVED,    CLOSED,      true",

            "CLOSED,      OPEN,        false",
            "CLOSED,      IN_PROGRESS, false",
            "CLOSED,      RESOLVED,    false",
            "CLOSED,      CLOSED,      false"
    })
    void shouldEvaluateAllSixteenTransitionsCorrectly(
            BugStatus current,
            BugStatus target,
            boolean expectedAllowed
    ) {
        assertEquals(expectedAllowed, current.canTransitionTo(target));

        if (expectedAllowed) {
            assertDoesNotThrow(() -> current.validateTransitionTo(target));
        } else {
            InvalidBugStateTransitionException exception = assertThrows(
                    InvalidBugStateTransitionException.class,
                    () -> current.validateTransitionTo(target)
            );
            assertEquals(current, exception.getCurrentStatus());
            assertEquals(target, exception.getTargetStatus());
        }
    }

    @Test
    void shouldRejectNullTargetStatus() {
        assertFalse(BugStatus.OPEN.canTransitionTo(null));

        InvalidBugStateTransitionException exception = assertThrows(
                InvalidBugStateTransitionException.class,
                () -> BugStatus.OPEN.validateTransitionTo(null)
        );
        assertEquals(BugStatus.OPEN, exception.getCurrentStatus());
        assertEquals(null, exception.getTargetStatus());
    }

    @Test
    void shouldUpdateBugStatusWhenTransitionIsValid() {
        Project project = new Project("BugTrack Core", "BTK", "Main platform");
        User reporter = new User("Ana Tester", "ana@bugtrack.io", "hashed-pass", Role.TESTER);
        Bug bug = new Bug("Login fails on empty payload", "Returns 500 instead of 400", Severity.HIGH, project, reporter);

        bug.changeStatus(BugStatus.IN_PROGRESS);
        assertEquals(BugStatus.IN_PROGRESS, bug.getStatus());

        bug.changeStatus(BugStatus.RESOLVED);
        assertEquals(BugStatus.RESOLVED, bug.getStatus());

        bug.changeStatus(BugStatus.CLOSED);
        assertEquals(BugStatus.CLOSED, bug.getStatus());
    }

    @Test
    void shouldKeepOriginalBugStatusWhenTransitionIsInvalid() {
        Project project = new Project("BugTrack Core", "BTK", "Main platform");
        User reporter = new User("Ana Tester", "ana@bugtrack.io", "hashed-pass", Role.TESTER);
        Bug bug = new Bug("Button misaligned", "Minor CSS issue", Severity.LOW, project, reporter);

        assertThrows(InvalidBugStateTransitionException.class, () -> bug.changeStatus(BugStatus.RESOLVED));
        assertEquals(BugStatus.OPEN, bug.getStatus());
    }
}
