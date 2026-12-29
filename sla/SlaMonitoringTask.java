package com.tms.demo.sla;

import java.util.List;
import java.util.Objects;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.tms.demo.notification.EmailNotificationService;
import com.tms.demo.ticket.Ticket;
import com.tms.demo.ticket.TicketRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class SlaMonitoringTask {

    private final TicketRepository ticketRepository;
    private final SlaService slaService;
    private final EmailNotificationService emailNotificationService;

    @Scheduled(fixedRate = 60000)
    @Transactional
    public void monitorSla() {

        List<Ticket> activeTickets =
                ticketRepository.findByStatusIn(
                        List.of("OPEN", "IN_PROGRESS"));

        for (Ticket ticket : activeTickets) {

            String previousStatus = ticket.getSlaStatus();

            slaService.updateTicketSlaStatus(ticket);

            String currentStatus = ticket.getSlaStatus();

            // Send email only when SLA status changes
            if (!Objects.equals(previousStatus, currentStatus)) {

                if ("WARNING".equals(currentStatus)
                        || "BREACHED".equals(currentStatus)) {

                    sendSlaEmail(ticket, currentStatus);
                }
            }
        }

        ticketRepository.saveAll(activeTickets);
    }

    private void sendSlaEmail(Ticket ticket, String status) {

        String subject = "SLA " + status + " - "
                + ticket.getTicketNumber();

        String body =
                "Hello,\n\n"
                + "An SLA status update has occurred for your ticket.\n\n"
                + "Ticket Number: " + ticket.getTicketNumber()
                + "\nSubject: " + ticket.getSubject()
                + "\nPriority: " + ticket.getPriority()
                + "\nSLA Status: " + status
                + "\n\nPlease visit the support portal for details.\n\n"
                + "Support Team";

        // Email customer
        if (ticket.getCustomer() != null) {

            emailNotificationService.queueEmail(
                    ticket.getCustomer().getEmail(),
                    subject,
                    body
            );
        }

        // Email assigned agent
        if (ticket.getAssignedAgent() != null) {

            emailNotificationService.queueEmail(
                    ticket.getAssignedAgent().getEmail(),
                    subject,
                    body
            );
        }
    }
}