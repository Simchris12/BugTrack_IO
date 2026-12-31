package com.bugtrackio.service;

import com.bugtrackio.dto.auth.AuthResponse;
import com.bugtrackio.dto.auth.LoginRequest;
import com.bugtrackio.dto.auth.RegisterRequest;
import com.bugtrackio.exception.DuplicateResourceException;
import com.bugtrackio.model.Role;
import com.bugtrackio.model.User;
import com.bugtrackio.repository.UserRepository;
import com.bugtrackio.security.CustomUserDetails;
import com.bugtrackio.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

//Handles user registration, credential authentication, and JWT issuance.
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    //Registers a new tester or developer account and returns a signed JWT.
    //request registration payload
    //authentication response containing the Bearer token and user summary
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.email());

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateResourceException("Email is already registered: " + normalizedEmail);
        }

        Role assignedRole = resolvePublicRole(request.role());
        String encodedPassword = passwordEncoder.encode(request.password());

        User user = new User(
                request.name().trim(),
                normalizedEmail,
                encodedPassword,
                assignedRole
        );

        User savedUser = userRepository.save(user);
        CustomUserDetails userDetails = new CustomUserDetails(savedUser);
        String token = jwtService.generateToken(userDetails);

        return AuthResponse.bearer(
                token,
                jwtService.getExpirationMs(),
                savedUser.getId(),
                savedUser.getName(),
                savedUser.getEmail(),
                savedUser.getRole()
        );
    }

    //Authenticates user credentials and returns a signed JWT.
    //request login credentials
    //authentication response containing the Bearer token and user summary
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.email());

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        String token = jwtService.generateToken(userDetails);

        return AuthResponse.bearer(
                token,
                jwtService.getExpirationMs(),
                userDetails.getId(),
                userDetails.getName(),
                userDetails.getEmail(),
                userDetails.getRole()
        );
    }

    private Role resolvePublicRole(Role requestedRole) {
        if (requestedRole == null) {
            return Role.TESTER;
        }
        if (requestedRole == Role.ADMIN) {
            throw new IllegalArgumentException("Self-registration with ADMIN role is not allowed.");
        }
        return requestedRole;
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}