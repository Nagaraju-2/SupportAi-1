
package com.tms.demo.security;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import com.tms.demo.audit.AuditLogService;
import com.tms.demo.auth.RefreshTokenService;
import com.tms.demo.user.User;
import com.tms.demo.user.UserService;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class GoogleOAuthSuccessHandler
        implements AuthenticationSuccessHandler {

    private final UserService userService;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final AuditLogService auditLogService;

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication)
            throws IOException, ServletException {

        OidcUser oidcUser = (OidcUser) authentication.getPrincipal();

        User user = userService.processGoogleUser(oidcUser);

        List<String> roles = user.getRoles()
                .stream()
                .map(role -> role.getName())
                .toList();

        String accessToken =
                jwtService.generateAccessToken(user.getId(), roles);

        String refreshToken =
                refreshTokenService.createRefreshToken(user);

        auditLogService.log(
                user.getId(),
                "GOOGLE_OAUTH_SESSION_CREATED",
                "AUTHENTICATION",
                user.getId(),
                "User successfully created a Google OAuth session",
                request
        );

        String encodedRoles = encode(
                roles.stream().collect(Collectors.joining(","))
        );

        String fragment =
                "accessToken=" + encode(accessToken)
                + "&refreshToken=" + encode(refreshToken)
                + "&userId=" + user.getId()
                + "&name=" + encode(user.getName())
                + "&email=" + encode(user.getEmail())
                + "&roles=" + encodedRoles;

        response.sendRedirect(
                frontendUrl + "/auth/callback#" + fragment
        );
    }

    private String encode(String value) {
        return URLEncoder.encode(
                value == null ? "" : value,
                StandardCharsets.UTF_8
        );
    }
}
