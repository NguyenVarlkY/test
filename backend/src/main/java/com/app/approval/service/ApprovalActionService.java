package com.app.approval.service;

import com.app.approval.dto.request.ApprovalActionDTO;
import com.app.approval.dto.response.ApprovalStepResponse;
import com.app.approval.entity.ApprovalAction;
import com.app.approval.entity.ApprovalStep;
import com.app.approval.entity.Request;
import com.app.approval.entity.User;
import com.app.approval.entity.enums.Action;
import com.app.approval.entity.enums.RequestStatus;
import com.app.approval.entity.enums.StepStatus;
import com.app.approval.exception.BadRequestException;
import com.app.approval.exception.ForbiddenException;
import com.app.approval.exception.ResourceNotFoundException;
import com.app.approval.repository.ApprovalActionRepository;
import com.app.approval.repository.ApprovalStepRepository;
import com.app.approval.repository.RequestRepository;
import com.app.approval.repository.UserRepository;
import com.app.approval.realtime.RealtimeWebSocketHandler;
import com.app.approval.debug.DebugLogger;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class ApprovalActionService {

    private static final Logger log = LoggerFactory.getLogger(ApprovalActionService.class);

    private final ApprovalStepRepository stepRepository;
    private final ApprovalActionRepository actionRepository;
    private final RequestRepository requestRepository;
    private final UserRepository userRepository;
    private final com.app.approval.service.AuditLogService auditLogService;
    private final DelegationService delegationService;
    private final AuditHashService auditHashService;
    private final RealtimeWebSocketHandler realtimeWebSocketHandler;

    public ApprovalActionService(
        ApprovalStepRepository stepRepository,
        ApprovalActionRepository actionRepository,
        RequestRepository requestRepository,
        UserRepository userRepository,
        AuditLogService auditLogService,
        DelegationService delegationService,
        AuditHashService auditHashService,
        RealtimeWebSocketHandler realtimeWebSocketHandler
    ) {
        this.stepRepository = stepRepository;
        this.actionRepository = actionRepository;
        this.requestRepository = requestRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
        this.delegationService = delegationService;
        this.auditHashService = auditHashService;
        this.realtimeWebSocketHandler = realtimeWebSocketHandler;
    }

    @Transactional
    public ApprovalStepResponse approve(
            UUID stepId,
            ApprovalActionDTO dto,
            String email) {
        if (dto == null) {
            throw new BadRequestException("Request body is required");
        }

        // #region agent log
        DebugLogger.log(
                "run1",
                "H4",
                "ApprovalActionService.approve:entry",
                "approve called",
                java.util.Map.of(
                        "stepId", String.valueOf(stepId),
                        "actorEmail", email,
                        "action", dto != null ? String.valueOf(dto.getAction()) : null
                )
        );
        // #endregion

        ApprovalStep step = stepRepository.findByIdWithApproverAndRequest(stepId)
            .orElseThrow(() ->
                new ResourceNotFoundException("Step not found"));

        if (step.getApprover() == null) {
            throw new BadRequestException("Step has no approver assigned");
        }
        if (step.getRequest() == null) {
            throw new BadRequestException("Step has no request");
        }

        User approver = userRepository.findByEmail(email)
            .orElseThrow(() ->
                new ResourceNotFoundException("User not found"));

        // Cho phep ADMIN duyệt bất kỳ step nào (full quyền),
        // còn user thường phải là approver hoặc delegate hợp lệ.
        if (!approver.isAdmin()) {
            if (!step.getApprover().getId().equals(approver.getId())) {
                boolean canActAsDelegate = delegationService
                    .findActiveDelegationsForDelegate(approver, java.time.LocalDateTime.now())
                    .stream()
                    .anyMatch(d -> d.getDelegator().getId().equals(step.getApprover().getId()));
                if (!canActAsDelegate) {
                    // #region agent log
                    DebugLogger.log(
                            "run1",
                            "H5",
                            "ApprovalActionService.approve:forbidden",
                            "actor not approver nor delegate",
                            java.util.Map.of(
                                    "stepId", String.valueOf(stepId),
                                    "actorEmail", email,
                                    "stepApproverEmail", step.getApprover() != null ? step.getApprover().getEmail() : null
                            )
                    );
                    // #endregion
                    throw new ForbiddenException("You do not have permission to act on this step");
                }
            }
        }

        if (step.getStatus() != StepStatus.PENDING) {
            // #region agent log
            DebugLogger.log(
                    "run1",
                    "H6",
                    "ApprovalActionService.approve:invalid_status",
                    "step not in PENDING status",
                    java.util.Map.of(
                            "stepId", String.valueOf(stepId),
                            "status", String.valueOf(step.getStatus())
                    )
            );
            // #endregion
            throw new BadRequestException("Only PENDING steps can be processed");
        }

        Action actionEnum = dto.getAction();
        if (actionEnum == null) {
            throw new BadRequestException("Action is required");
        }

        com.app.approval.util.ProfanityValidator
            .validateClean("comment", dto.getComment());

        ApprovalAction action = new ApprovalAction();
        action.setStep(step);
        action.setUser(approver);
        action.setAction(actionEnum);
        action.setComment(dto.getComment());
        auditHashService.computeAndSetHashes(action);
        actionRepository.save(action);

        // #region agent log
        DebugLogger.log(
                "run1",
                "H7",
                "ApprovalActionService.approve:after_save_action",
                "action persisted",
                java.util.Map.of(
                        "stepId", String.valueOf(stepId),
                        "actorEmail", email,
                        "action", String.valueOf(actionEnum)
                )
        );
        // #endregion

        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        if (actionEnum == Action.APPROVE) {
            step.setStatus(StepStatus.APPROVED);
            step.setActedAt(now);
        } else if (actionEnum == Action.REJECT) {
            step.setStatus(StepStatus.REJECTED);
            step.setActedAt(now);
        }
        step.setActionComment(dto.getComment() != null && !dto.getComment().isBlank() ? dto.getComment().trim() : null);
        stepRepository.save(step);

        updateRequestStatus(step.getRequest(), actionEnum, step);

        String requestTitle = step.getRequest() != null ? step.getRequest().getTitle() : null;
        Integer stepOrder = step.getStepOrder();
        String approverEmail = step.getApprover() != null ? step.getApprover().getEmail() : null;
        auditLogService.logApprovalAction(
            email, actionEnum.name(), step.getRequest().getId().toString(),
            stepId.toString(), dto.getComment(), requestTitle, stepOrder, approverEmail);

        log.info("Step {} processed by {} with action {}",
            stepId, email, actionEnum);

        realtimeWebSocketHandler.broadcast(Map.of(
            "type", "step_processed",
            "stepId", stepId.toString(),
            "action", actionEnum.name(),
            "requestId", step.getRequest().getId().toString()
        ));
        return toResponse(step);
    }

    @Transactional
    public List<ApprovalStepResponse> bulkApprove(List<UUID> stepIds, String email) {
        return stepIds.stream()
            .map(id -> {
                try {
                    ApprovalActionDTO dto = new ApprovalActionDTO();
                    dto.setAction(Action.APPROVE);
                    return approve(id, dto, email);
                } catch (Exception e) {
                    log.warn("Bulk approve skipped for step {}: {}", id, e.getMessage());
                    return null;
                }
            })
            .filter(java.util.Objects::nonNull)
            .toList();
    }

    /**
     * Cập nhật trạng thái request sau khi xử lý một step.
     * @param actedStep step vừa được duyệt/từ chối (dùng cho reject: exclude khỏi remaining; cho approve: lấy stepOrder để mở bước tiếp theo).
     */
    private void updateRequestStatus(Request request, Action action, ApprovalStep actedStep) {
        if (action == Action.REJECT) {
            request.setStatus(RequestStatus.REJECTED);
            requestRepository.save(request);
            stepRepository.flush();
            java.time.LocalDateTime now = java.time.LocalDateTime.now();
            for (StepStatus status : java.util.List.of(StepStatus.PENDING, StepStatus.WAITING)) {
                List<ApprovalStep> remaining = stepRepository.findByRequestAndStatus(request, status);
                for (ApprovalStep s : remaining) {
                    if (actedStep != null && actedStep.getId().equals(s.getId())) continue;
                    s.setStatus(StepStatus.REJECTED);
                    s.setActedAt(now);
                    stepRepository.save(s);
                }
            }
            return;
        }

        if (action == Action.APPROVE && actedStep != null) {
            List<ApprovalStep> steps = stepRepository
                .findByRequestOrderByStepOrderAsc(request);

            // Mở bước tiếp theo: tìm step WAITING có step_order nhỏ nhất > bước vừa duyệt → set PENDING
            int justApprovedOrder = actedStep.getStepOrder();
            steps.stream()
                .filter(s -> s.getStatus() == StepStatus.WAITING && s.getStepOrder() > justApprovedOrder)
                .min(java.util.Comparator.comparingInt(ApprovalStep::getStepOrder))
                .ifPresent(next -> {
                    next.setStatus(StepStatus.PENDING);
                    stepRepository.save(next);
                });

            boolean allApproved = !steps.isEmpty() && steps.stream()
                .filter(s -> s.getStatus() != StepStatus.SKIPPED && s.getStatus() != StepStatus.WAITING)
                .allMatch(s -> s.getStatus() == StepStatus.APPROVED || Boolean.FALSE.equals(s.getIsRequired()));
            if (allApproved) {
                request.setStatus(RequestStatus.APPROVED);
                requestRepository.save(request);
            }
        }
    }

    private ApprovalStepResponse toResponse(ApprovalStep step) {
        ApprovalStepResponse res = new ApprovalStepResponse();
        res.setId(step.getId());
        res.setRequestId(step.getRequest() != null ? step.getRequest().getId() : null);
        res.setRequestTitle(step.getRequest() != null ? step.getRequest().getTitle() : null);
        res.setStepOrder(step.getStepOrder());
        if (step.getApprover() != null) {
            res.setApproverEmail(step.getApprover().getEmail());
            res.setApproverName(step.getApprover().getFullName());
            if (step.getApprover().getDepartment() != null) {
                res.setApproverDepartment(step.getApprover().getDepartment().getName());
            }
            if (step.getApprover().getJobTitle() != null) {
                res.setApproverJobTitle(step.getApprover().getJobTitle().getName());
            }
        }
        res.setStatus(step.getStatus());
        res.setNote(step.getNote());
        return res;
    }
}

