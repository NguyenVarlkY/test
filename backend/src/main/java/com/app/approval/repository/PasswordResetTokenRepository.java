package com.app.approval.repository;

import com.app.approval.entity.PasswordResetToken;
import com.app.approval.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, UUID> {

    Optional<PasswordResetToken> findByTokenAndUsedFalseAndExpiresAtAfter(
        String token, LocalDateTime now);

    void deleteByUser(User user);
}
