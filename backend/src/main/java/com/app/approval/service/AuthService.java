// service/AuthService.java
package com.app.approval.service;

import com.app.approval.dto.request.ForgotPasswordRequest;
import com.app.approval.dto.request.LoginRequest;
import com.app.approval.dto.request.RegisterRequest;
import com.app.approval.dto.request.ResetPasswordRequest;
import com.app.approval.dto.response.AuthResponse;
import com.app.approval.entity.PasswordResetToken;
import com.app.approval.entity.User;
import com.app.approval.entity.enums.RoleType;
import com.app.approval.exception.BadRequestException;
import com.app.approval.repository.PasswordResetTokenRepository;
import com.app.approval.repository.UserRepository;
import com.app.approval.util.JwtUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class AuthService {

    private static final int RESET_TOKEN_VALID_HOURS = 1;

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authManager;

    public AuthService(
        UserRepository userRepository,
        PasswordResetTokenRepository resetTokenRepository,
        PasswordEncoder passwordEncoder,
        JwtUtil jwtUtil,
        AuthenticationManager authManager
    ) {
        this.userRepository = userRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.authManager = authManager;
    }

    @Transactional(readOnly = true)
    public boolean hasAdmin() {
        return userRepository.countByRole(RoleType.ADMIN) > 0;
    }

    @Transactional
    public AuthResponse register(RegisterRequest dto) {
        String email = dto.getEmail();
        String rawPassword = dto.getPassword();
        String fullName = dto.getFullName();

        if (email == null || email.trim().isEmpty()) {
            throw new BadRequestException("Email is required");
        }

        // Check email tồn tại chưa
        if (userRepository.existsByEmail(email)) {
            throw new BadRequestException("Email already in use");
        }

        if (rawPassword == null || rawPassword.length() < 6) {
            throw new BadRequestException("Password must be at least 6 characters");
        }

        if (fullName == null || fullName.trim().isEmpty()) {
            throw new BadRequestException("Full name is required");
        }

        // Luon tao user voi role REQUESTER, admin moi co the nang cap sau
        User user = new User();
        user.setEmail(email.trim());
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setFullName(fullName.trim());
        user.setRole(RoleType.REQUESTER);
        user.setActive(true);

        userRepository.save(user);
        log.info("User registered: {}", user.getUsername());

        String token = jwtUtil.generateToken(user.getUsername(), user.getRole().name(), user.getSuperAdmin());

        return new AuthResponse(
            token,
            user.getUsername(),
            user.getFullName(),
            user.getRole().name(),
            user.getAvatarUrl(),
            user.getDepartment() != null ? user.getDepartment().getName() : null,
            Boolean.TRUE.equals(user.getSuperAdmin())
        );
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest dto) {
        // Spring Security validate email + password — reuse loaded User to avoid 2nd DB query
        Authentication auth;
        try {
            auth = authManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                    dto.getEmail(),
                    dto.getPassword()
                )
            );
        } catch (BadCredentialsException e) {
            throw new BadRequestException("Invalid email or password");
        }

        User user = (User) auth.getPrincipal();

        String token = jwtUtil.generateToken(user.getUsername(), user.getRole().name(), user.getSuperAdmin());
        log.info("User logged in: {}", user.getUsername());

        return new AuthResponse(
            token,
            user.getUsername(),
            user.getFullName(),
            user.getRole().name(),
            user.getAvatarUrl(),
            user.getDepartment() != null ? user.getDepartment().getName() : null,
            Boolean.TRUE.equals(user.getSuperAdmin())
        );
    }

    @Transactional
    public void forgotPassword(ForgotPasswordRequest dto) {
        String email = dto.getEmail();
        if (email == null || email.trim().isEmpty()) {
            return;
        }

        User user = userRepository.findByEmail(email.trim()).orElse(null);
        if (user == null) {
            log.warn("Forgot password requested for unknown email: {}", email);
            return;
        }
        resetTokenRepository.deleteByUser(user);
        String rawToken = UUID.randomUUID().toString().replace("-", "");
        PasswordResetToken token = new PasswordResetToken();
        token.setToken(rawToken);
        token.setUser(user);
        token.setExpiresAt(LocalDateTime.now().plusHours(RESET_TOKEN_VALID_HOURS));
        token.setUsed(false);
        resetTokenRepository.save(token);
        log.info("Reset token created for {} (send link with token in production)", user.getUsername());
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest dto) {
        PasswordResetToken pt = resetTokenRepository
            .findByTokenAndUsedFalseAndExpiresAtAfter(dto.getToken(), LocalDateTime.now())
            .orElseThrow(() -> new BadRequestException("Invalid or expired reset token"));
        User user = pt.getUser();
        user.setPasswordHash(passwordEncoder.encode(dto.getNewPassword()));
        userRepository.save(user);
        pt.setUsed(true);
        resetTokenRepository.save(pt);
        log.info("Password reset completed for {}", user.getUsername());
    }
}