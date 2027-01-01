package com.bugtrackio.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

//Default {@link EmailSender} implementation that logs outbound emails via SLF4J.
//Can be replaced by an SMTP implementation without modifying event listeners.
@Service
public class LoggingEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(LoggingEmailSender.class);

    @Override
    public void send(String to, String subject, String body) {
        log.info(
                "Simulated email dispatch on thread [{}] -> to={}, subject='{}', body='{}'",
                Thread.currentThread().getName(),
                to,
                subject,
                body
        );
    }
}