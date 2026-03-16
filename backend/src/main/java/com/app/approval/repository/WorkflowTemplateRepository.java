package com.app.approval.repository;

import com.app.approval.entity.WorkflowTemplate;
import com.app.approval.entity.enums.WorkflowStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface WorkflowTemplateRepository extends JpaRepository<WorkflowTemplate, UUID>, JpaSpecificationExecutor<WorkflowTemplate> {
    List<WorkflowTemplate> findByStatusOrderByUpdatedAtDesc(WorkflowStatus status);

    Optional<WorkflowTemplate> findFirstByDepartmentIgnoreCaseAndRequestTypeIgnoreCaseAndStatusOrderByUpdatedAtDesc(
        String department, String requestType, WorkflowStatus status);

    List<WorkflowTemplate> findByDepartmentIgnoreCaseAndRequestTypeIgnoreCaseAndStatusOrderByNameAsc(
        String department, String requestType, WorkflowStatus status);

    /** Số workflow APPROVED cùng (department, requestType), dùng để ép unique khi approve. */
    long countByDepartmentIgnoreCaseAndRequestTypeIgnoreCaseAndStatus(
        String department, String requestType, WorkflowStatus status);

    /** Số workflow APPROVED cùng (department, requestType) trừ template excludeId (dùng khi activate). */
    long countByDepartmentIgnoreCaseAndRequestTypeIgnoreCaseAndStatusAndIdNot(
        String department, String requestType, WorkflowStatus status, UUID excludeId);

    @Query("""
        SELECT w FROM WorkflowTemplate w
        WHERE lower(w.department) = lower(:department)
          AND lower(w.requestType) = lower(:requestType)
          AND w.status <> com.app.approval.entity.enums.WorkflowStatus.INACTIVE
          AND (
                (:minAmount IS NULL OR w.maxAmount IS NULL OR :minAmount < w.maxAmount)
            AND (:maxAmount IS NULL OR w.minAmount IS NULL OR :maxAmount > w.minAmount)
          )
    """)
    List<WorkflowTemplate> findOverlappingTemplates(
        @Param("department") String department,
        @Param("requestType") String requestType,
        @Param("minAmount") java.math.BigDecimal minAmount,
        @Param("maxAmount") java.math.BigDecimal maxAmount);

    /** Distinct request types from workflows with given status (e.g. APPROVED for dropdown in request form). */
    @Query("SELECT DISTINCT w.requestType FROM WorkflowTemplate w WHERE w.status = :status ORDER BY w.requestType")
    List<String> findDistinctRequestTypesByStatus(@Param("status") WorkflowStatus status);
}

