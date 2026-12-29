package com.tms.demo.security;

import java.util.Map;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/test/authorization")
public class AuthorizationTestController {

    @GetMapping("/customer")
    @PreAuthorize("hasAuthority('ROLE_CUSTOMER')")
    public Map<String, String> customerAccess() {
        return Map.of("message", "Customer access granted");
    }

    @GetMapping("/agent")
    @PreAuthorize("hasAuthority('ROLE_AGENT')")
    public Map<String, String> agentAccess() {
        return Map.of("message", "Agent access granted");
    }

    @GetMapping("/admin")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public Map<String, String> adminAccess() {
        return Map.of("message", "Admin access granted");
    }
}