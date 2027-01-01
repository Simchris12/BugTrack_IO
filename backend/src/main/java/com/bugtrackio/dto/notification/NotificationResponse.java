package com.bugtrackio.dto.notification;

import java.time.Instant;

//Public API representation of an in-app user notification.
public record NotificationResponse(
        Long id,
        String message,
        boolean read,
        Long bugId,
        Instant createdAt
) {
}