
package com.tms.demo.ticket;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tms.demo.ticket.dto.TicketRequest;
import com.tms.demo.ticket.dto.TicketResponse;
import com.tms.demo.ticket.dto.TicketStatusRequest;
import com.tms.demo.ticket.dto.TicketHistoryResponse;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketService ticketService;

    // Create ticket
    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<TicketResponse> createTicket(
            @Valid @RequestBody TicketRequest request,
            @AuthenticationPrincipal Long userId) {

        TicketResponse response =
                ticketService.createTicket(request, userId);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(response);
    }

    // Get logged-in customer's tickets
    @GetMapping("/my-tickets")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<TicketResponse>> getMyTickets(
            @AuthenticationPrincipal Long userId) {

        List<TicketResponse> tickets =
                ticketService.getMyTickets(userId);

        return ResponseEntity.ok(tickets);
    }

    // Get ticket by ID
    @GetMapping("/{ticketId}")
    public ResponseEntity<TicketResponse> getTicketById(
            @PathVariable Long ticketId,
            @AuthenticationPrincipal Long userId) {

        TicketResponse response =
                ticketService.getTicketById(ticketId, userId);

        return ResponseEntity.ok(response);
    }

    // Get tickets based on user role
    @GetMapping
    public ResponseEntity<List<TicketResponse>> getTickets(
            @AuthenticationPrincipal Long userId) {

        return ResponseEntity.ok(
                ticketService.getTickets(userId));
    }

    // Update ticket status
    @PatchMapping("/{ticketId}/status")
    public ResponseEntity<TicketResponse> updateTicketStatus(
            @PathVariable Long ticketId,
            @Valid @RequestBody TicketStatusRequest request,
            @AuthenticationPrincipal Long userId) {

        TicketResponse response =
                ticketService.updateTicketStatus(
                        ticketId, userId, request.status());

        return ResponseEntity.ok(response);
    }

    // Get ticket history
    @GetMapping("/{ticketId}/history")
    public ResponseEntity<List<TicketHistoryResponse>> getTicketHistory(
            @PathVariable Long ticketId,
            @AuthenticationPrincipal Long userId) {

        List<TicketHistoryResponse> history =
                ticketService.getTicketHistory(ticketId, userId);

        return ResponseEntity.ok(history);
    }
}
