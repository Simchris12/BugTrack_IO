package com.bugtrackio.mapper;

import com.bugtrackio.dto.notification.NotificationResponse;
import com.bugtrackio.model.Notification;
import org.springframework.stereotype.Component;

//Maps {@link Notification} domain entities to API response DTOs.
@Component
public class NotificationMapper {

    public NotificationResponse toResponse(Notification notification) {
        return new NotificationResponse(
                notification.getId(),
                notification.getMessage(),
                notification.isRead(),
                notification.getBug().getId(),
                notification.getCreatedAt()
        );
    }
}