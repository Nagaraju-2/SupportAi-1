package com.tms.demo.auth;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import com.tms.demo.audit.AuditLogService;
import com.tms.demo.user.User;
import com.tms.demo.user.UserService;
import com.tms.demo.security.JwtService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final AuditLogService auditLogService;
    private final PasswordService passwordService;

    // ==========================================
    // EMAIL + PASSWORD LOGIN
    // ==========================================

    @PostMapping("/login")
    public RefreshResponse login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {

        User user = passwordService.authenticate(
                request.email(),
                request.password()
        );

        List<String> roles = user.getRoles()
                .stream()
                .map(role -> role.getName())
                .toList();

        String accessToken = jwtService.generateAccessToken(
                user.getId(),
                roles
        );

        String refreshToken =
                refreshTokenService.createRefreshToken(user);

        auditLogService.log(
                user.getId(),
                "EMAIL_PASSWORD_LOGIN",
                "AUTHENTICATION",
                user.getId(),
                "User successfully logged in using email and password",
                httpRequest
        );

        return new RefreshResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                roles,
                accessToken,
                refreshToken,
                "Bearer",
                900
        );
    }

    // ==========================================
    // SET OR CHANGE PASSWORD
    // ==========================================

    @PostMapping("/password")
    public Map<String, String> setPassword(
            Authentication authentication,
            @Valid @RequestBody SetPasswordRequest request,
            HttpServletRequest httpRequest) {

        Long userId = (Long) authentication.getPrincipal();

        passwordService.setPassword(
                userId,
                request,
                httpRequest
        );

        return Map.of(
                "message",
                "Password saved successfully"
        );
    }

    // ==========================================
    // GOOGLE LOGIN: CURRENT USER
    // ==========================================

    @GetMapping("/me")
    public Map<String, Object> getCurrentUser(
            @AuthenticationPrincipal OidcUser oidcUser) {

        User user = userService.processGoogleUser(oidcUser);

        List<String> roles = user.getRoles()
                .stream()
                .map(role -> role.getName())
                .toList();

        String accessToken = jwtService.generateAccessToken(
                user.getId(), roles
        );

        Map<String, Object> response = new HashMap<>();

        response.put("userId", user.getId());
        response.put("name", user.getName());
        response.put("email", user.getEmail());
        response.put("roles", roles);
        response.put("accessToken", accessToken);
        response.put("tokenType", "Bearer");
        response.put("expiresIn", 900);

        return response;
    }

    // ==========================================
    // GOOGLE OAUTH SESSION
    // ==========================================

    @GetMapping("/session")
    public Map<String, Object> createSession(
            @AuthenticationPrincipal OidcUser oidcUser) {

        User user = userService.processGoogleUser(oidcUser);

        List<String> roles = user.getRoles()
                .stream()
                .map(role -> role.getName())
                .toList();

        String accessToken = jwtService.generateAccessToken(
                user.getId(), roles
        );

        String refreshToken =
                refreshTokenService.createRefreshToken(user);

        auditLogService.log(
                user.getId(),
                "GOOGLE_OAUTH_SESSION_CREATED",
                "AUTHENTICATION",
                user.getId(),
                "User successfully created a Google OAuth session",
                null
        );

        Map<String, Object> response = new HashMap<>();

        response.put("userId", user.getId());
        response.put("name", user.getName());
        response.put("email", user.getEmail());
        response.put("roles", roles);
        response.put("accessToken", accessToken);
        response.put("refreshToken", refreshToken);
        response.put("tokenType", "Bearer");
        response.put("expiresIn", 900);

        return response;
    }

    // ==========================================
    // REFRESH ACCESS TOKEN
    // ==========================================

    @PostMapping("/refresh")
    public RefreshResponse refreshAccessToken(
            @Valid @RequestBody RefreshRequest request) {

        RefreshTokenService.RotationResult result;

        try {
            result = refreshTokenService.rotateRefreshToken(
                    request.refreshToken()
            );

        } catch (RuntimeException exception) {

            auditLogService.log(
                    null,
                    "TOKEN_REFRESH_FAILED",
                    "AUTHENTICATION",
                    null,
                    "Refresh token operation failed",
                    null
            );

            throw exception;
        }

        User user = result.user();

        List<String> roles = user.getRoles()
                .stream()
                .map(role -> role.getName())
                .toList();

        String accessToken = jwtService.generateAccessToken(
                user.getId(), roles
        );

        auditLogService.log(
                user.getId(),
                "TOKEN_REFRESHED",
                "AUTHENTICATION",
                user.getId(),
                "User successfully refreshed access token",
                null
        );

        return new RefreshResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                roles,
                accessToken,
                result.refreshToken(),
                "Bearer",
                900
        );
    }

    // ==========================================
    // LOGOUT
    // ==========================================

    @PostMapping("/logout")
    public Map<String, String> logout(
            @Valid @RequestBody LogoutRequest request) {

        User user = refreshTokenService.revokeRefreshToken(
                request.refreshToken()
        );

        auditLogService.log(
                user.getId(),
                "LOGOUT",
                "AUTHENTICATION",
                user.getId(),
                "User logged out and refresh token was revoked",
                null
        );

        return Map.of("message", "Logged out successfully");
    }
}