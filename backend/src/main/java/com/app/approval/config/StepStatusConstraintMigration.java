package com.app.approval.config;

import jakarta.annotation.PostConstruct;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Đảm bảo constraint approval_steps_status_check trong Postgres
 * cho phép đầy đủ các giá trị enum StepStatus hiện tại
 * (PENDING, APPROVED, REJECTED, SKIPPED, WAITING).
 *
 * Khi trước schema tạo bảng chưa có WAITING, insert WAITING sẽ bị lỗi 500.
 * Migration nhẹ này sửa lại constraint cho đúng.
 */
@Component
@Profile("postgres")
public class StepStatusConstraintMigration {

    private static final Logger log = LoggerFactory.getLogger(StepStatusConstraintMigration.class);

    @PersistenceContext
    private EntityManager entityManager;

    @PostConstruct
    @Transactional
    public void fixStepStatusConstraint() {
        try {
            // Xóa constraint cũ nếu tồn tại
            entityManager.createNativeQuery(
                "ALTER TABLE approval_steps DROP CONSTRAINT IF EXISTS approval_steps_status_check"
            ).executeUpdate();

            // Tạo lại constraint bao gồm đầy đủ trạng thái enum hiện tại
            entityManager.createNativeQuery(
                "ALTER TABLE approval_steps " +
                "ADD CONSTRAINT approval_steps_status_check " +
                "CHECK (status IN ('PENDING','APPROVED','REJECTED','SKIPPED','WAITING'))"
            ).executeUpdate();

            log.info("approval_steps_status_check constraint updated to include all StepStatus values.");
        } catch (Exception ex) {
            // Không làm fail ứng dụng nếu không có quyền / bảng không tồn tại
            log.warn("Could not update approval_steps_status_check constraint: {}", ex.getMessage());
        }
    }
}

