
package com.tms.demo.ticket;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import org.springframework.security.core.annotation.AuthenticationPrincipal;

import jakarta.validation.Valid;

import com.tms.demo.ticket.dto.TicketMessageRequest;
import com.tms.demo.ticket.dto.TicketMessageResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/tickets/{ticketId}/messages")
@RequiredArgsConstructor
public class TicketMessageController {

    private final TicketMessageService messageService;

    // Send a message
    @PostMapping
    public TicketMessageResponse sendMessage(
            @PathVariable Long ticketId,
            @AuthenticationPrincipal Long userId,
            @Valid @RequestBody TicketMessageRequest request) {

        return messageService.sendMessage(ticketId, userId, request);
    }

    // Get all messages for a ticket
    @GetMapping
    public List<TicketMessageResponse> getMessages(
            @PathVariable Long ticketId,
            @AuthenticationPrincipal Long userId) {

        return messageService.getMessages(ticketId, userId);
    }
}
