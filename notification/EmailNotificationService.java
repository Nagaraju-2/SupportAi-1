package com.tms.demo.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmailNotificationService {

    private static final Logger log =
            LoggerFactory.getLogger(EmailNotificationService.class);

    private final ApplicationEventPublisher eventPublisher;
    private final JavaMailSender mailSender;

    @Value("${app.mail.from}")
    private String fromEmail;

    // Queue email to be sent after transaction commits
    public void queueEmail(
            String to,
            String subject,
            String body) {

        if (to == null || to.isBlank()) {
            log.warn("Email skipped because recipient address is missing.");
            return;
        }

        eventPublisher.publishEvent(
                new EmailNotificationEvent(to, subject, body));
    }

    // Send only after successful database commit
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void sendEmail(EmailNotificationEvent event) {

        try {
            SimpleMailMessage message = new SimpleMailMessage();

            message.setFrom(fromEmail);
            message.setTo(event.to());
            message.setSubject(event.subject());
            message.setText(event.body());

            mailSender.send(message);

            log.info("Email sent successfully to {}", event.to());

        } catch (Exception exception) {

            // Email failure must not break ticket operations
            log.error(
                    "Could not send email to {}: {}",
                    event.to(),
                    exception.getMessage()
            );
        }
    }
}