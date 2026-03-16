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
 * Đảm bảo constraint requests_status_check trong Postgres
 * cho phép tất cả các giá trị enum RequestStatus hiện tại
 * (DRAFT, PENDING, APPROVED, REJECTED, CANCELLED, WITHDRAWN).
 *
 * Khi trước schema tạo bảng không có DRAFT, insert DRAFT sẽ bị lỗi 500.
 * Migration nhẹ này sửa lại constraint cho đúng.
 */
@Component
@Profile("postgres")
public class RequestStatusConstraintMigration {

    private static final Logger log = LoggerFactory.getLogger(RequestStatusConstraintMigration.class);

    @PersistenceContext
    private EntityManager entityManager;

    @PostConstruct
    @Transactional
    public void fixRequestStatusConstraint() {
        try {
            // Xóa constraint cũ nếu tồn tại
            entityManager.createNativeQuery(
                "ALTER TABLE requests DROP CONSTRAINT IF EXISTS requests_status_check"
            ).executeUpdate();

            // Tạo lại constraint bao gồm đầy đủ trạng thái enum hiện tại
            entityManager.createNativeQuery(
                "ALTER TABLE requests " +
                "ADD CONSTRAINT requests_status_check " +
                "CHECK (status IN ('DRAFT','PENDING','APPROVED','REJECTED','CANCELLED','WITHDRAWN'))"
            ).executeUpdate();

            log.info("requests_status_check constraint updated to include all RequestStatus values.");
        } catch (Exception ex) {
            // Không làm fail ứng dụng nếu không có quyền / bảng không tồn tại
            log.warn("Could not update requests_status_check constraint: {}", ex.getMessage());
        }
    }
}

