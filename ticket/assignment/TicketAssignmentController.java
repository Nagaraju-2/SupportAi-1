package com.tms.demo.ticket.assignment;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/tickets")
@RequiredArgsConstructor
public class TicketAssignmentController {

    private final TicketAssignmentService assignmentService;

    @PatchMapping("/{ticketId}/assignment")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<TicketAssignmentResponse> updateAssignment(
            @PathVariable Long ticketId,
            @RequestBody TicketAssignmentRequest request,
            @AuthenticationPrincipal Long adminId) {

        return ResponseEntity.ok(assignmentService.updateAssignment(
                ticketId, request.agentId(), adminId));
    }
}
