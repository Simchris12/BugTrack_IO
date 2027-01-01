package com.bugtrackio.dto.notification;

//Response payload containing the number of unread notifications for the current user.
public record UnreadCountResponse(
        long unreadCount
) {
}
