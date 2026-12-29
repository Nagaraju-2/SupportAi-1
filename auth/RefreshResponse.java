package com.tms.demo.auth;

import java.util.List;

public record RefreshResponse(
        Long userId,
        String name,
        String email,
        List<String> roles,
        String accessToken,
        String refreshToken,
        String tokenType,
        long expiresIn
) {
}