package com.app.approval.repository;

import com.app.approval.entity.ApprovalAction;
import com.app.approval.entity.ApprovalStep;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.lang.StackWalker.Option;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ApprovalActionRepository
        extends JpaRepository<ApprovalAction, UUID> {

    List<ApprovalAction> findByStep(ApprovalStep step);
    List<ApprovalAction> findByStepIn(List<ApprovalStep> steps);
    List<ApprovalAction> findByStep_RequestId(UUID requestId);
    List<ApprovalAction> findByStep_RequestIdOrderByCreatedAtAsc(UUID requestId);
    List<ApprovalAction> findByStep_RequestIdAndUserId(UUID requestId, UUID userId);
    List<ApprovalAction> findByStep_RequestIdAndStep_StepOrder(UUID requestId, int stepOrder);
    List<ApprovalAction> findByStep_RequestIdAndStep_StepOrderAndUserId(UUID requestId, int stepOrder, UUID userId);
    List<ApprovalAction> findByStep_RequestIdAndStep_StepOrderAndAction(UUID requestId, int stepOrder, String action);
    List<ApprovalAction> findByStep_RequestIdAndStep_StepOrderAndActionAndUserId(UUID requestId, int stepOrder, String action, UUID userId);
    List<ApprovalAction> findByStep_RequestIdAndAction(UUID requestId, String action);  
    List<ApprovalAction> findByStep_RequestIdAndActionAndUserId(UUID requestId, String action, UUID userId);
    List<ApprovalAction> findByStep_RequestIdAndActionAndStep_StepOrder(UUID requestId, String action, int stepOrder);
    List<ApprovalAction> findByStep_RequestIdAndActionAndStep_StepOrderAndUserId(UUID requestId, String action, int stepOrder, UUID userId);
    Optional<ApprovalAction> findFirstByStep_RequestIdAndActionOrderByCreatedAtDesc(UUID requestId, String action);
    Optional<ApprovalAction> findFirstByStep_RequestIdAndActionAndStep_StepOrderOrderByCreatedAtDesc(UUID requestId, String action, int stepOrder);
    Optional<ApprovalAction> findFirstByStep_RequestIdAndActionAndStep_StepOrderAndUserIdOrderByCreatedAtDesc(UUID requestId, String action, int stepOrder, UUID userId);
    Optional<ApprovalAction> findFirstByStep_RequestIdAndActionAndUserIdOrderByCreatedAtDesc(UUID requestId, String action, UUID userId);
    Optional<ApprovalAction> findFirstByStep_RequestIdOrderByCreatedAtDesc(UUID requestId);
    Optional<ApprovalAction> findFirstByStep_RequestIdAndUserIdOrderByCreatedAtDesc(UUID requestId, UUID userId);
    Optional<ApprovalAction> findFirstByStep_RequestIdAndStep_StepOrderOrderByCreatedAtDesc(UUID requestId, int stepOrder);    
 Page<ApprovalAction> findByStep_RequestIdAndStep_StepOrder(UUID requestId, int stepOrder, Pageable pageable);
    Page<ApprovalAction> findByStep_RequestIdAndStep_StepOrderAndAction(UUID requestId, int stepOrder, String action, Pageable pageable);
    Page<ApprovalAction> findByStep_RequestIdAndStep_StepOrderAndUserId(UUID requestId, int stepOrder, UUID userId, Pageable pageable);
    Page<ApprovalAction> findByStep_RequestIdAndStep_StepOrderAndActionAndUserId(UUID requestId, int stepOrder, String action, UUID userId, Pageable pageable);
    Page<ApprovalAction> findByStep_RequestIdAndAction(UUID requestId, String action, Pageable pageable);
    Page<ApprovalAction> findByStep_RequestIdAndActionAndUserId(UUID requestId, String action, UUID userId, Pageable pageable);
    Page<ApprovalAction> findByStep_RequestIdAndActionAndStep_StepOrder(UUID requestId, String action, int stepOrder, Pageable pageable);
    Page<ApprovalAction> findByStep_RequestIdAndActionAndStep_StepOrderAndUserId(UUID requestId, String action, int stepOrder, UUID userId, Pageable pageable);
    Page<ApprovalAction> findByStep_RequestId(UUID requestId, Pageable pageable);
    Page<ApprovalAction> findByStep_RequestIdAndUserId(UUID requestId, UUID userId, Pageable pageable);
}
