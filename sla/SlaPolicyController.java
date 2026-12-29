package com.tms.demo.sla;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;

import com.tms.demo.sla.dto.SlaPolicyRequest;
import com.tms.demo.sla.dto.SlaPolicyResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/sla-policies")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class SlaPolicyController {

    private final SlaService slaService;

    @GetMapping
    public ResponseEntity<List<SlaPolicyResponse>> getAllPolicies() {

        return ResponseEntity.ok(slaService.getAllPolicies());
    }

    @PostMapping
    public ResponseEntity<SlaPolicyResponse> createPolicy(
            @Valid @RequestBody SlaPolicyRequest request) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(slaService.createPolicy(request));
    }

    @PutMapping("/{policyId}")
    public ResponseEntity<SlaPolicyResponse> updatePolicy(
            @PathVariable Long policyId,
            @Valid @RequestBody SlaPolicyRequest request) {

        return ResponseEntity.ok(
                slaService.updatePolicy(policyId, request));
    }
}