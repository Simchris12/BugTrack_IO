package com.bugtrackio.service;

import com.bugtrackio.dto.notification.NotificationResponse;
import com.bugtrackio.dto.notification.UnreadCountResponse;
import com.bugtrackio.exception.ResourceNotFoundException;
import com.bugtrackio.mapper.NotificationMapper;
import com.bugtrackio.model.Notification;
import com.bugtrackio.repository.NotificationRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

//Handles querying and read-state management for authenticated user notifications.
@Service
public class NotificationService {

    private static final int MAX_PAGE_SIZE = 50;

    private final NotificationRepository notificationRepository;
    private final NotificationMapper notificationMapper;

    public NotificationService(
            NotificationRepository notificationRepository,
            NotificationMapper notificationMapper
    ) {
        this.notificationRepository = notificationRepository;
        this.notificationMapper = notificationMapper;
    }

    @Transactional(readOnly = true)
    public Page<NotificationResponse> findByUserId(Long userId, Pageable pageable) {
        Pageable safePageable = sanitizePageable(pageable);
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, safePageable)
                .map(notificationMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public UnreadCountResponse countUnread(Long userId) {
        long count = notificationRepository.countByUserIdAndReadFalse(userId);
        return new UnreadCountResponse(count);
    }

    @Transactional
    public NotificationResponse markAsRead(Long notificationId, Long userId) {
        Notification notification = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Notification not found with id: " + notificationId
                ));

        notification.markAsRead();
        Notification saved = notificationRepository.save(notification);
        return notificationMapper.toResponse(saved);
    }

    private Pageable sanitizePageable(Pageable pageable) {
        int pageSize = Math.min(pageable.getPageSize(), MAX_PAGE_SIZE);
        return PageRequest.of(pageable.getPageNumber(), pageSize, pageable.getSort());
    }
}
