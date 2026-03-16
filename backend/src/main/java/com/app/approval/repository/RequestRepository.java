package com.app.approval.repository;

import com.app.approval.entity.Request;
import com.app.approval.entity.User;
import com.app.approval.entity.enums.RequestStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RequestRepository
        extends JpaRepository<Request, UUID>, JpaSpecificationExecutor<Request> {

    Page<Request> findByDeletedAtIsNull(Pageable pageable);

    Optional<Request> findByIdAndDeletedAtIsNull(UUID id);

    @Query("SELECT r FROM Request r LEFT JOIN FETCH r.createdBy WHERE r.id = :id AND r.deletedAt IS NULL")
    Optional<Request> findByIdAndDeletedAtIsNullWithCreator(@Param("id") UUID id);

    Page<Request> findByCreatedByAndDeletedAtIsNull(User user, Pageable pageable);

    Page<Request> findByStatusAndDeletedAtIsNull(RequestStatus status, Pageable pageable);

    long countByStatusAndDeletedAtIsNull(RequestStatus status);

    long countByCreatedByAndStatusAndDeletedAtIsNull(User createdBy, RequestStatus status);

    long countByStatusAndDeletedAtIsNullAndCreatedAtBetween(
        RequestStatus status, LocalDateTime start, LocalDateTime end);

    /**
     * PENDING requests with deadline in [from, to].
     * requests.status is character varying → bind as String name, not ordinal.
     */
    @Query(value = "SELECT * FROM requests WHERE status = :statusName AND deleted_at IS NULL AND deadline BETWEEN :from AND :to ORDER BY deadline ASC", nativeQuery = true)
    java.util.List<Request> findNearDeadlineByStatus(
        @Param("statusName") String statusName,
        @Param("from") LocalDateTime from,
        @Param("to") LocalDateTime to);

    @Query(value = "SELECT r.* FROM requests r INNER JOIN users u ON u.id = r.created_by WHERE r.status = :statusName AND r.deleted_at IS NULL AND u.email = :createdByEmail AND r.deadline BETWEEN :from AND :to ORDER BY r.deadline ASC", nativeQuery = true)
    java.util.List<Request> findNearDeadlineByStatusAndCreator(
        @Param("statusName") String statusName,
        @Param("createdByEmail") String createdByEmail,
        @Param("from") LocalDateTime from,
        @Param("to") LocalDateTime to);

    @Query(value = "SELECT r.* FROM requests r WHERE r.status = :statusName AND r.deleted_at IS NULL AND LOWER(TRIM(r.department)) = LOWER(TRIM(:departmentCode)) AND r.deadline BETWEEN :from AND :to ORDER BY r.deadline ASC", nativeQuery = true)
    java.util.List<Request> findNearDeadlineByStatusAndDepartment(
        @Param("statusName") String statusName,
        @Param("departmentCode") String departmentCode,
        @Param("from") LocalDateTime from,
        @Param("to") LocalDateTime to);

    java.util.List<Request> findByStatusAndDeletedAtIsNullAndDeadlineIsNotNullAndDeadlineBefore(
        RequestStatus status, LocalDateTime before);

    /**
     * LEAVE requests của user (createdBy) có khoảng from_date–to_date trùng với [from, to],
     * status in (DRAFT, PENDING, APPROVED), chưa xóa.
     * Dùng để kiểm tra không cho xin nghỉ trùng ngày.
     * @param excludeId bỏ qua request này (khi update); null khi create.
     */
    @Query("SELECT r FROM Request r JOIN FETCH r.createdBy WHERE r.workflowTemplate.id = :workflowId AND r.status IN :statuses AND r.deletedAt IS NULL")
    List<Request> findByWorkflowTemplate_IdAndStatusInAndDeletedAtIsNull(
        @Param("workflowId") UUID workflowId, @Param("statuses") List<RequestStatus> statuses);

    @Query("SELECT r FROM Request r WHERE r.createdBy.id = :userId AND UPPER(r.requestType) = 'LEAVE' "
        + "AND r.deletedAt IS NULL AND r.status IN ('DRAFT','PENDING','APPROVED') "
        + "AND r.fromDate IS NOT NULL AND r.toDate IS NOT NULL "
        + "AND r.fromDate <= :to AND r.toDate >= :from "
        + "AND (:excludeId IS NULL OR r.id <> :excludeId)")
    java.util.List<Request> findOverlappingLeaveByUser(
        @Param("userId") UUID userId,
        @Param("from") LocalDateTime from,
        @Param("to") LocalDateTime to,
        @Param("excludeId") UUID excludeId);

    /** Requests chưa xóa có request_type không thuộc LEAVE, OVERTIME, EXPENSE, OTHER (so sánh không phân biệt hoa thường). */
    @Query("SELECT r FROM Request r WHERE r.deletedAt IS NULL AND LOWER(r.requestType) NOT IN ('leave','overtime','expense','other')")
    java.util.List<Request> findByDeletedAtIsNullAndRequestTypeNotInAllowed();
}
