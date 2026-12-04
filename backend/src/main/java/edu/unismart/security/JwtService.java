package edu.unismart.security;

import edu.unismart.model.enums.RoleName;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Service de génération et validation des jetons JWT (HS256).
 */
public class JwtService {

    private static final String DEFAULT_SECRET =
            "UniSmart-SOA-Academic-Platform-2026-Super-Secret-Key-For-HS256-Signing";
    private static final long STANDARD_EXPIRY_MS = 1000L * 60 * 60 * 12; // 12 heures
    private static final long REMEMBER_ME_EXPIRY_MS = 1000L * 60 * 60 * 24 * 7; // 7 jours

    private final SecretKey secretKey;

    public JwtService() {
        String envSecret = System.getenv("UNISMART_JWT_SECRET");
        String effective = (envSecret != null && envSecret.length() >= 32) ? envSecret : DEFAULT_SECRET;
        this.secretKey = Keys.hmacShaKeyFor(effective.getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(Long userId, String email, Set<RoleName> roles, boolean rememberMe) {
        long now = System.currentTimeMillis();
        long ttl = rememberMe ? REMEMBER_ME_EXPIRY_MS : STANDARD_EXPIRY_MS;
        List<String> roleNames = roles.stream().map(Enum::name).toList();

        return Jwts.builder()
                .subject(email)
                .claim("uid", userId)
                .claim("roles", roleNames)
                .issuedAt(new Date(now))
                .expiration(new Date(now + ttl))
                .signWith(secretKey)
                .compact();
    }

    public AuthPrincipal parseToken(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(secretKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            Long userId = claims.get("uid", Long.class);
            if (userId == null) {
                Number num = claims.get("uid", Number.class);
                userId = num != null ? num.longValue() : null;
            }
            String email = claims.getSubject();
            List<?> rawRoles = claims.get("roles", List.class);
            Set<RoleName> roles = rawRoles == null ? Set.of() : rawRoles.stream()
                    .map(Object::toString)
                    .map(RoleName::valueOf)
                    .collect(Collectors.toSet());

            return new AuthPrincipal(userId, email, roles);
        } catch (JwtException | IllegalArgumentException ex) {
            return null;
        }
    }
}
