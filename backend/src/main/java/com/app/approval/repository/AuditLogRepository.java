package com.app.approval.repository;

import com.app.approval.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {

    Page<AuditLog> findByOrderByCreatedAtDesc(Pageable pageable);

    Page<AuditLog> findByTargetTypeAndTargetIdOrderByCreatedAtDesc(String targetType, String targetId, Pageable pageable);

    Page<AuditLog> findByTargetTypeOrderByCreatedAtDesc(String targetType, Pageable pageable);

    Page<AuditLog> findByTargetTypeAndActorEmailOrderByCreatedAtDesc(String targetType, String actorEmail, Pageable pageable);
}
