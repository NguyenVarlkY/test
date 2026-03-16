package com.app.approval.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import com.app.approval.entity.ApprovalStep;
import com.app.approval.entity.Request;
import com.app.approval.entity.User;
import com.app.approval.entity.enums.RequestStatus;
import com.app.approval.entity.enums.StepStatus;

@Repository
public interface ApprovalStepRepository extends JpaRepository<ApprovalStep, UUID> {
    List <ApprovalStep> findByRequestOrderByStepOrderAsc(Request request);
    Optional<ApprovalStep> findByIdAndApprover(UUID id, User approver);
    boolean existsByRequestAndStepOrder(
        Request request, int stepOrder  
    );
// ApprovalStepRepository.java
Optional<ApprovalStep> findByRequestAndApproverAndStatus(
    Request request, User approver, StepStatus status);
    List<ApprovalStep> findByRequestAndApprover(Request request, User approver);
List<ApprovalStep> findByRequestAndStatus(Request request, StepStatus status);
List    <ApprovalStep> findByRequest(Request request);
List    <ApprovalStep> findByRequestAndStepOrder(Request request, int stepOrder);
List   <ApprovalStep> findByRequestAndStepOrderGreaterThan(Request request, int stepOrder);
List   <ApprovalStep> findByRequestAndStepOrderGreaterThanEqual(Request request, int stepOrder);
List  <ApprovalStep> findByRequestAndStepOrderLessThan(Request request, int stepOrder);
List  <ApprovalStep> findByRequestAndStepOrderLessThanEqual(Request request, int stepOrder);
List <ApprovalStep> findByRequestAndApproverAndStepOrder(Request request, User approver, int stepOrder);
List <ApprovalStep> findByRequestAndApproverAndStepOrderGreaterThan(Request request, User approver, int stepOrder);
List    <ApprovalStep> findByRequestAndApproverAndStepOrderGreaterThanEqual(Request request, User approver, int stepOrder);
List   <ApprovalStep> findByRequestAndApproverAndStepOrderLessThan(Request request, User approver, int stepOrder);  
List  <ApprovalStep> findByRequestAndApproverAndStepOrderLessThanEqual(Request request, User approver, int stepOrder);
List <ApprovalStep> findByRequestAndStatusAndStepOrder(Request request, StepStatus status, int stepOrder);
List <ApprovalStep> findByRequestAndStatusAndStepOrderGreaterThan(Request request, StepStatus status, int stepOrder);
List   <ApprovalStep> findByRequestAndStatusAndStepOrderGreaterThanEqual(Request request, StepStatus status, int stepOrder);
List  <ApprovalStep> findByRequestAndStatusAndStepOrderLessThan(Request request, StepStatus status, int stepOrder);
List <ApprovalStep> findByRequestAndStatusAndStepOrderLessThanEqual(Request request, StepStatus status, int stepOrder);
List <ApprovalStep> findByRequestAndApproverAndStatusAndStepOrder(Request request, User approver, StepStatus status, int stepOrder);
List <ApprovalStep> findByRequestAndApproverAndStatusAndStepOrderGreaterThan(Request request, User approver, StepStatus status, int stepOrder);
List  <ApprovalStep> findByRequestAndApproverAndStatusAndStepOrderGreaterThanEqual(Request request, User approver, StepStatus status, int stepOrder);
List <ApprovalStep> findByRequestAndApproverAndStatusAndStepOrderLessThan(Request request, User approver, StepStatus status, int stepOrder);
List <ApprovalStep> findByRequestAndApproverAndStatusAndStepOrderLessThanEqual(Request request, User approver, StepStatus status, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndApproverAndStatusOrderByCreatedAtDesc(Request request, User approver, StepStatus status);
Optional <ApprovalStep> findFirstByRequestAndApproverOrderByCreatedAtDesc(Request request, User approver);
Optional <ApprovalStep> findFirstByRequestAndStepOrder(Request request, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndStepOrderGreaterThan(Request request, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndStepOrderGreaterThanEqual(Request request, int
    stepOrder);
Optional <ApprovalStep> findFirstByRequestAndStepOrderLessThan(Request request, int stepOrder); 
Optional <ApprovalStep> findFirstByRequestAndStepOrderLessThanEqual(Request request, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndApproverAndStepOrder(Request request, User
    approver, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndApproverAndStepOrderGreaterThan(Request request
    , User approver, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndApproverAndStepOrderGreaterThanEqual(Request
    request, User approver, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndApproverAndStepOrderLessThan(Request request
    , User approver, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndApproverAndStepOrderLessThanEqual(Request request
    , User approver, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndStatusAndStepOrder(Request request, StepStatus status, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndStatusAndStepOrderGreaterThan(Request request,
    StepStatus status, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndStatusAndStepOrderGreaterThanEqual(Request request
    , StepStatus status, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndStatusAndStepOrderLessThan(Request request,
    StepStatus status, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndStatusAndStepOrderLessThanEqual(Request request
    , StepStatus status, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndApproverAndStatusAndStepOrder(Request request
    , User approver, StepStatus status, int stepOrder); 
Optional <ApprovalStep> findFirstByRequestAndApproverAndStatusAndStepOrderGreaterThan(Request request
    , User approver, StepStatus status, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndApproverAndStatusAndStepOrderGreaterThanEqual(Request request
    , User approver, StepStatus status, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndApproverAndStatusAndStepOrderLessThan(Request request
    , User approver, StepStatus status, int stepOrder);
Optional <ApprovalStep> findFirstByRequestAndApproverAndStatusAndStepOrderLessThanEqual(Request request
    , User approver, StepStatus status, int stepOrder);
Page<ApprovalStep> findByRequestAndApproverAndStatus(Request request, User approver, StepStatus status, Pageable pageable);
Page<ApprovalStep> findByRequestAndApprover(Request request, User approver, Pageable
    pageable);
Page<ApprovalStep> findByRequestAndStatus(Request request, StepStatus status, Pageable pageable);
Page<ApprovalStep> findByRequest(Request request, Pageable pageable);
Page<ApprovalStep> findByRequestAndStepOrder(Request request, int stepOrder, Pageable pageable);
Page<ApprovalStep> findByRequestAndStepOrderGreaterThan(Request request, int stepOrder
    , Pageable pageable);
Page<ApprovalStep> findByRequestAndStepOrderGreaterThanEqual(Request request, int stepOrder
    , Pageable pageable);
Page<ApprovalStep> findByRequestAndStepOrderLessThan(Request request, int stepOrder
    , Pageable pageable);
Page<ApprovalStep> findByRequestAndStepOrderLessThanEqual(Request request, int stepOrder
    , Pageable pageable);
Page<ApprovalStep> findByRequestAndApproverAndStepOrder(Request request, User approver, int stepOrder, Pageable pageable);
Page<ApprovalStep> findByRequestAndApproverAndStepOrderGreaterThan(Request request,
    User approver, int stepOrder, Pageable pageable);
Page<ApprovalStep> findByRequestAndApproverAndStepOrderGreaterThanEqual(Request request,
    User approver, int stepOrder, Pageable pageable);
Page<ApprovalStep> findByRequestAndApproverAndStepOrderLessThan(Request request,
    User approver, int stepOrder, Pageable pageable);
Page<ApprovalStep> findByRequestAndApproverAndStepOrderLessThanEqual(Request request,
    User approver, int stepOrder, Pageable pageable);
Page<ApprovalStep> findByRequestAndStatusAndStepOrder(Request request, StepStatus status, int stepOrder, Pageable pageable);

Page<ApprovalStep> findByRequestAndStatusAndStepOrderGreaterThanEqual(Request request,
    StepStatus status, int stepOrder, Pageable pageable);

Page<ApprovalStep> findByRequestAndStatusAndStepOrderLessThanEqual(Request request,
    StepStatus status, int stepOrder, Pageable pageable);
Page<ApprovalStep> findByRequestAndApproverAndStatusAndStepOrder(Request request, User approver, StepStatus status, int stepOrder, Pageable pageable);
Page<ApprovalStep> findByRequestAndApproverAndStatusAndStepOrderGreaterThan(Request
    request, User approver, StepStatus status, int stepOrder, Pageable pageable);
Page<ApprovalStep> findByRequestAndApproverAndStatusAndStepOrderGreaterThanEqual
    (Request request, User approver, StepStatus status, int stepOrder, Pageable pageable);
Page<ApprovalStep> findByRequestAndApproverAndStatusAndStepOrderLessThan(Request request, User approver, StepStatus status, int stepOrder, Pageable pageable);
Page<ApprovalStep> findByRequestAndApproverAndStatusAndStepOrderLessThanEqual(Request request, User approver, StepStatus status, int stepOrder, Pageable pageable);
   Page<ApprovalStep> findByApproverAndStatus(
    User approver, StepStatus status, Pageable pageable);
    List<ApprovalStep> findByApproverAndStatus(User appover, StepStatus status);

    /**
     * Lấy approval steps đang PENDING của approver trên các request đang PENDING (chưa xóa).
     * - s.status là enum STRING (approval_steps.status là varchar)
     * - r.status dùng String name (requests.status là varchar)
     */
    @Query(value = "SELECT s.* FROM approval_steps s INNER JOIN requests r ON r.id = s.request_id WHERE s.approver_id = :approverId AND s.status = :stepStatus AND r.status = :reqStatus AND r.deleted_at IS NULL", nativeQuery = true)
    List<ApprovalStep> findPendingByApproverAndActiveRequestNative(
        @Param("approverId") java.util.UUID approverId,
        @Param("stepStatus") String stepStatus,
        @Param("reqStatus") String reqStatus);

    @Query("SELECT s FROM ApprovalStep s LEFT JOIN FETCH s.approver LEFT JOIN FETCH s.request WHERE s.approver.id IN :approverIds AND s.status = :stepStatus AND s.request.status = :reqStatus AND s.request.deletedAt IS NULL ORDER BY s.request.createdAt DESC, s.stepOrder ASC")
    List<ApprovalStep> findPendingByApproverIdInAndActiveRequest(
        @Param("approverIds") java.util.List<java.util.UUID> approverIds,
        @Param("stepStatus") StepStatus stepStatus,
        @Param("reqStatus") RequestStatus reqStatus);

    List<ApprovalStep> findByStatusAndCreatedAtBefore(StepStatus status, java.time.LocalDateTime before);

    @Query("SELECT s FROM ApprovalStep s LEFT JOIN FETCH s.approver LEFT JOIN FETCH s.request WHERE s.id = :id")
    Optional<ApprovalStep> findByIdWithApproverAndRequest(@Param("id") UUID id);
}

