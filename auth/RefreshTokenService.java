
package com.tms.demo.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tms.demo.user.User;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private final RefreshTokenRepository refreshTokenRepository;

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private static final long REFRESH_TOKEN_DAYS = 7;

    // Result returned after successful token rotation
    public record RotationResult(User user, String refreshToken) {
    }

    // Generate and store a new refresh token
    @Transactional
    public String createRefreshToken(User user) {

        String rawToken = generateRandomToken();

        RefreshToken refreshToken = new RefreshToken();

        refreshToken.setUser(user);
        refreshToken.setTokenHash(hashToken(rawToken));
        refreshToken.setExpiresAt(
                LocalDateTime.now(ZoneOffset.UTC)
                        .plusDays(REFRESH_TOKEN_DAYS)
        );

        refreshTokenRepository.save(refreshToken);

        return rawToken;
    }

    // Validate old token and issue a new one
    @Transactional
    public RotationResult rotateRefreshToken(String rawToken) {

        if (rawToken == null || rawToken.isBlank()) {
            throw new InvalidRefreshTokenException(
                    "Refresh token is required"
            );
        }

        String tokenHash = hashToken(rawToken);

        RefreshToken oldToken = refreshTokenRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Invalid refresh token"
                        )
                );

        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);

        if (oldToken.getRevokedAt() != null) {
            throw new InvalidRefreshTokenException(
                    "Refresh token has been revoked"
            );
        }

        if (!oldToken.getExpiresAt().isAfter(now)) {
            throw new InvalidRefreshTokenException(
                    "Refresh token has expired"
            );
        }

        User user = oldToken.getUser();

        if (!user.isActive()) {
            throw new InvalidRefreshTokenException(
                    "User account is inactive"
            );
        }

        // Load roles while transaction is active
        user.getRoles().size();

        // Revoke old token
        oldToken.setRevokedAt(now);

        // Create replacement token
        String newRawToken = createRefreshToken(user);

        return new RotationResult(user, newRawToken);
    }

    // Generate cryptographically secure random token
    private String generateRandomToken() {

        byte[] randomBytes = new byte[32];

        SECURE_RANDOM.nextBytes(randomBytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);
    }

    // SHA-256 hashing
    private String hashToken(String token) {

        try {
            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hash = digest.digest(
                    token.getBytes(StandardCharsets.UTF_8)
            );

            return Base64.getEncoder().encodeToString(hash);

        } catch (Exception exception) {
            throw new InvalidRefreshTokenException(
                    "Unable to process refresh token"
            );
        }
    }

    // Revoke refresh token and return its owner
    @Transactional
    public User revokeRefreshToken(String rawToken) {

        if (rawToken == null || rawToken.isBlank()) {
            throw new InvalidRefreshTokenException(
                    "Refresh token is required"
            );
        }

        String tokenHash = hashToken(rawToken);

        RefreshToken token = refreshTokenRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() ->
                        new InvalidRefreshTokenException(
                                "Invalid refresh token"
                        )
                );

        if (token.getRevokedAt() == null) {
            token.setRevokedAt(
                    LocalDateTime.now(ZoneOffset.UTC)
            );
        }

        return token.getUser();
    }
}
