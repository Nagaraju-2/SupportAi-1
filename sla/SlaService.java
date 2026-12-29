package com.tms.demo.sla;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.tms.demo.sla.dto.SlaPolicyRequest;
import com.tms.demo.sla.dto.SlaPolicyResponse;
import com.tms.demo.ticket.Ticket;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class SlaService {

    private final SlaPolicyRepository slaPolicyRepository;

    // Calculate SLA deadlines when a ticket is created
    public void initializeTicketSla(Ticket ticket) {

        SlaPolicy policy = slaPolicyRepository
                .findByPriorityAndActiveTrue(ticket.getPriority())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Active SLA policy not found for priority "
                                + ticket.getPriority()));

        LocalDateTime now = LocalDateTime.now();

        ticket.setFirstResponseDueAt(
                now.plusMinutes(policy.getFirstResponseMinutes()));

        ticket.setResolutionDueAt(
                now.plusMinutes(policy.getResolutionMinutes()));

        ticket.setSlaStatus("ON_TRACK");
    }

    // Record the first agent/admin response
    public void markFirstResponse(Ticket ticket) {

        if (ticket.getFirstRespondedAt() == null) {
            ticket.setFirstRespondedAt(LocalDateTime.now());
        }

        updateTicketSlaStatus(ticket);
    }

    // Calculate current SLA status
    public void updateTicketSlaStatus(Ticket ticket) {

        SlaPolicy policy = slaPolicyRepository
                .findByPriorityAndActiveTrue(ticket.getPriority())
                .orElse(null);

        if (policy == null) {
            return;
        }

        LocalDateTime now = LocalDateTime.now();

        boolean responseBreached =
                ticket.getFirstRespondedAt() == null
                && ticket.getFirstResponseDueAt() != null
                && now.isAfter(ticket.getFirstResponseDueAt());

        boolean resolutionCompleted =
                "RESOLVED".equals(ticket.getStatus())
                || "CLOSED".equals(ticket.getStatus());

        boolean resolutionBreached =
                !resolutionCompleted
                && ticket.getResolutionDueAt() != null
                && now.isAfter(ticket.getResolutionDueAt());

        if (responseBreached || resolutionBreached) {
            ticket.setSlaStatus("BREACHED");
            return;
        }

        boolean responseWarning =
                ticket.getFirstRespondedAt() == null
                && ticket.getFirstResponseDueAt() != null
                && !now.isBefore(
                        ticket.getFirstResponseDueAt()
                                .minusMinutes(policy.getWarningBeforeMinutes()));

        boolean resolutionWarning =
                !resolutionCompleted
                && ticket.getResolutionDueAt() != null
                && !now.isBefore(
                        ticket.getResolutionDueAt()
                                .minusMinutes(policy.getWarningBeforeMinutes()));

        if (responseWarning || resolutionWarning) {
            ticket.setSlaStatus("WARNING");
        } else {
            ticket.setSlaStatus("ON_TRACK");
        }
    }

    // Get all SLA policies
    @Transactional(readOnly = true)
    public List<SlaPolicyResponse> getAllPolicies() {

        return slaPolicyRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    // Create a new SLA policy
    @Transactional
    public SlaPolicyResponse createPolicy(SlaPolicyRequest request) {

        validateRequest(request);

        String priority = request.priority().trim().toUpperCase();

        if (slaPolicyRepository.findByPriority(priority).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "SLA policy already exists for this priority");
        }

        SlaPolicy policy = new SlaPolicy();

        policy.setPriority(priority);
        policy.setFirstResponseMinutes(request.firstResponseMinutes());
        policy.setResolutionMinutes(request.resolutionMinutes());
        policy.setWarningBeforeMinutes(request.warningBeforeMinutes());
        policy.setActive(request.active() != null
                ? request.active()
                : true);

        return mapToResponse(slaPolicyRepository.save(policy));
    }

    // Update an existing SLA policy
    @Transactional
    public SlaPolicyResponse updatePolicy(
            Long policyId,
            SlaPolicyRequest request) {

        validateRequest(request);

        SlaPolicy policy = slaPolicyRepository.findById(policyId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "SLA policy not found"));

        String priority = request.priority().trim().toUpperCase();

        slaPolicyRepository.findByPriority(priority)
                .filter(existing -> !existing.getId().equals(policyId))
                .ifPresent(existing -> {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Another SLA policy already uses this priority");
                });

        policy.setPriority(priority);
        policy.setFirstResponseMinutes(request.firstResponseMinutes());
        policy.setResolutionMinutes(request.resolutionMinutes());
        policy.setWarningBeforeMinutes(request.warningBeforeMinutes());

        if (request.active() != null) {
            policy.setActive(request.active());
        }

        return mapToResponse(slaPolicyRepository.save(policy));
    }

    private void validateRequest(SlaPolicyRequest request) {

        if (request == null
                || request.priority() == null
                || request.priority().isBlank()
                || request.firstResponseMinutes() == null
                || request.firstResponseMinutes() <= 0
                || request.resolutionMinutes() == null
                || request.resolutionMinutes() <= 0
                || request.warningBeforeMinutes() == null
                || request.warningBeforeMinutes() < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid SLA policy details");
        }
    }

    private SlaPolicyResponse mapToResponse(SlaPolicy policy) {

        return new SlaPolicyResponse(
                policy.getId(),
                policy.getPriority(),
                policy.getFirstResponseMinutes(),
                policy.getResolutionMinutes(),
                policy.getWarningBeforeMinutes(),
                policy.getActive(),
                policy.getCreatedAt(),
                policy.getUpdatedAt()
        );
    }
}