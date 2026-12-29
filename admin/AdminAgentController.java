package com.tms.demo.admin;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.tms.demo.user.UserRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/admin/agents")
@RequiredArgsConstructor
public class AdminAgentController {

    private final UserRepository userRepository;

    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Transactional(readOnly = true)
    public List<AgentDirectoryResponse> getActiveAgents() {
        return userRepository.findAll().stream()
                .filter(user -> user.isActive())
                .filter(user -> user.getRoles().stream()
                        .anyMatch(role -> "ROLE_AGENT".equals(role.getName())))
                .map(user -> new AgentDirectoryResponse(
                        user.getId(), user.getName(), user.getEmail(), user.isActive()))
                .toList();
    }
}
