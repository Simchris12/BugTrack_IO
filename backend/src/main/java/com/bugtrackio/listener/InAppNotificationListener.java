package com.bugtrackio.listener;

import com.bugtrackio.config.AsyncConfig;
import com.bugtrackio.event.BugStatusChangedEvent;
import com.bugtrackio.model.Bug;
import com.bugtrackio.model.Notification;
import com.bugtrackio.repository.BugRepository;
import com.bugtrackio.repository.NotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

//Asynchronous observer that persists in-app dashboard notifications after a bug status change commits.
@Component
public class InAppNotificationListener {

    private static final Logger log = LoggerFactory.getLogger(InAppNotificationListener.class);

    private final BugRepository bugRepository;
    private final NotificationRepository notificationRepository;

    public InAppNotificationListener(
            BugRepository bugRepository,
            NotificationRepository notificationRepository
    ) {
        this.bugRepository = bugRepository;
        this.notificationRepository = notificationRepository;
    }

    @Async(AsyncConfig.NOTIFICATION_EXECUTOR)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onBugStatusChanged(BugStatusChangedEvent event) {
        try {
            Bug bug = bugRepository.findWithDetailsById(event.bugId()).orElse(null);
            if (bug == null) {
                log.warn("In-app notification skipped: bug {} was not found.", event.bugId());
                return;
            }

            String message = "Bug #%d (%s) changed status from %s to %s."
                    .formatted(bug.getId(), bug.getTitle(), event.previousStatus(), event.newStatus());

            Notification notification = new Notification(message, bug.getReporter(), bug);
            notificationRepository.save(notification);

            log.info(
                    "In-app notification persisted on thread [{}] for userId={}, bugId={}",
                    Thread.currentThread().getName(),
                    bug.getReporter().getId(),
                    bug.getId()
            );
        } catch (Exception ex) {
            log.error(
                    "Failed to persist in-app notification for bugId={} on thread [{}]: {}",
                    event.bugId(),
                    Thread.currentThread().getName(),
                    ex.getMessage(),
                    ex
            );
        }
    }
}