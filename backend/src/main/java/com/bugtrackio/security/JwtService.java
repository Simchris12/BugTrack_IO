package com.bugtrackio.security;

import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTVerifier;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.interfaces.DecodedJWT;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;

//Generates and verifies HMAC-SHA256 signed JWT tokens for stateless authentication.
@Service
public class JwtService {

    private static final String ISSUER = "bugtrack-io";
    private static final int MIN_SECRET_BYTES = 32;

    private final Algorithm algorithm;
    private final JWTVerifier verifier;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms}") long expirationMs
    ) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "JWT secret must be configured and at least 32 bytes long for HMAC256."
            );
        }
        this.algorithm = Algorithm.HMAC256(secret);
        this.verifier = JWT.require(this.algorithm)
                .withIssuer(ISSUER)
                .build();
        this.expirationMs = expirationMs;
    }


    //Generates a signed JWT containing user identity and role claims.
    //user authenticated user details,
    //compact JWT string.
    public String generateToken(CustomUserDetails user) {
        Instant now = Instant.now();
        Instant expiresAt = now.plusMillis(expirationMs);

        return JWT.create()
                .withIssuer(ISSUER)
                .withSubject(user.getEmail())
                .withClaim("userId", user.getId())
                .withClaim("role", user.getRole().name())
                .withIssuedAt(now)
                .withExpiresAt(expiresAt)
                .sign(algorithm);
    }


    //Verifies token signature, issuer, and expiration.
    //token raw JWT string without the "Bearer " prefix.
    //return decoded JWT payload.
    public DecodedJWT verifyToken(String token) {
        return verifier.verify(token);
    }

    public long getExpirationMs() {
        return expirationMs;
    }
}
