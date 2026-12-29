package com.tms.demo.admin;

public record AgentDirectoryResponse(
        Long id,
        String name,
        String email,
        boolean active
) {}
