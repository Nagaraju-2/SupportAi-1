package com.tms.demo.ticket.assignment;

public record TicketAssignmentResponse(
        Long ticketId,
        String ticketNumber,
        Long assignedAgentId,
        String assignedAgentName,
        String assignmentStatus
) {}
