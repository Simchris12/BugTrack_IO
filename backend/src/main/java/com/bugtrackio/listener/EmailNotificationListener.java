package com.bugtrackio.listener;

import com.bugtrackio.config.AsyncConfig;
import com.bugtrackio.event.BugStatusChangedEvent;
import com.bugtrackio.model.Bug;
import com.bugtrackio.repository.BugRepository;
import com.bugtrackio.service.EmailSender;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

//Asynchronous observer that dispatches email alerts after a bug status change commits.
@Component
public class EmailNotificationListener {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationListener.class);

    private final BugRepository bugRepository;
    private final EmailSender emailSender;

    public EmailNotificationListener(BugRepository bugRepository, EmailSender emailSender) {
        this.bugRepository = bugRepository;
        this.emailSender = emailSender;
    }

    @Async(AsyncConfig.NOTIFICATION_EXECUTOR)
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onBugStatusChanged(BugStatusChangedEvent event) {
        try {
            Bug bug = bugRepository.findWithDetailsById(event.bugId()).orElse(null);
            if (bug == null) {
                log.warn("Email notification skipped: bug {} was not found.", event.bugId());
                return;
            }

            String recipientEmail = bug.getReporter().getEmail();
            String subject = "[BugTrack_IO] Bug #%d status updated to %s"
                    .formatted(bug.getId(), event.newStatus());
            String body = "Hello %s, bug #%d ('%s') changed status from %s to %s."
                    .formatted(
                            bug.getReporter().getName(),
                            bug.getId(),
                            bug.getTitle(),
                            event.previousStatus(),
                            event.newStatus()
                    );

            emailSender.send(recipientEmail, subject, body);
        } catch (Exception ex) {
            log.error(
                    "Failed to send email notification for bugId={} on thread [{}]: {}",
                    event.bugId(),
                    Thread.currentThread().getName(),
                    ex.getMessage(),
                    ex
            );
        }
    }
}