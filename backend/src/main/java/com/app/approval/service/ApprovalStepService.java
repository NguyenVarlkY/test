package com.app.approval.service;

import com.app.approval.dto.request.AddStepDTO;
import com.app.approval.dto.response.ApprovalStepResponse;
import com.app.approval.entity.ApprovalStep;
import com.app.approval.entity.Request;
import com.app.approval.entity.User;
import com.app.approval.entity.enums.StepStatus;
import com.app.approval.exception.BadRequestException;
import com.app.approval.exception.ResourceNotFoundException;
import com.app.approval.repository.ApprovalStepRepository;
import com.app.approval.repository.RequestRepository;
import com.app.approval.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.app.approval.entity.enums.RequestStatus;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;

@Service
public class ApprovalStepService {

    private static final Logger log = LoggerFactory.getLogger(ApprovalStepService.class);

    private final ApprovalStepRepository stepRepository;
    private final RequestRepository requestRepository;
    private final UserRepository userRepository;
    private final DelegationService delegationService;
    private final NotificationService notificationService;
    private final AuditLogService auditLogService;

    public ApprovalStepService(
        ApprovalStepRepository stepRepository,
        RequestRepository requestRepository,
        UserRepository userRepository,
        DelegationService delegationService,
        NotificationService notificationService,
        AuditLogService auditLogService
    ) {
        this.stepRepository = stepRepository;
        this.requestRepository = requestRepository;
        this.userRepository = userRepository;
        this.delegationService = delegationService;
        this.notificationService = notificationService;
        this.auditLogService = auditLogService;
    }

    /**
     * Admin thêm / ghi đè bước duyệt thủ công lên request (override workflow).
     * Upsert theo stepOrder: nếu đã tồn tại thì thay approver và reset về PENDING.
     */
    @Transactional
    public ApprovalStepResponse addStep(UUID requestId, AddStepDTO dto, String actorEmail) {
        Request request = requestRepository
            .findByIdAndDeletedAtIsNull(requestId)
            .orElseThrow(() -> new ResourceNotFoundException("Request not found"));

        User approver = userRepository
            .findByEmail(dto.getApproverEmail())
            .orElseThrow(() -> new ResourceNotFoundException("Approver not found: " + dto.getApproverEmail()));

        if (request.getCreatedBy() != null
            && request.getCreatedBy().getId().equals(approver.getId())) {
            throw new BadRequestException("You cannot assign yourself as approver");
        }

        com.app.approval.util.ProfanityValidator.validateClean("note", dto.getNote());

        ApprovalStep step = stepRepository
            .findFirstByRequestAndStepOrder(request, dto.getStepOrder())
            .orElse(null);

        if (step == null) {
            step = new ApprovalStep();
            step.setRequest(request);
            step.setStepOrder(dto.getStepOrder());
        }
        step.setApprover(approver);
        step.setStatus(StepStatus.PENDING);
        step.setActedAt(null);
        step.setNote(dto.getNote());
        stepRepository.save(step);

        auditLogService.logRequestAddStep(actorEmail, requestId.toString(), request.getTitle(),
            dto.getApproverEmail(), dto.getStepOrder(), dto.getNote());
        notificationService.createForUser(approver,
            "Approval step assigned: Request \"" + request.getTitle() + "\" (step " + dto.getStepOrder() + ")");
        log.info("Added step {} to request {}", dto.getStepOrder(), requestId);
        return toResponse(step);
    }

    @Transactional
    public List<ApprovalStepResponse> getSteps(UUID requestId) {
        Request request = requestRepository
            .findByIdAndDeletedAtIsNull(requestId)
            .orElseThrow(() -> new ResourceNotFoundException("Request not found"));
        return stepRepository
            .findByRequestOrderByStepOrderAsc(request)
            .stream()
            .map(this::toResponse)
            .toList();
    }

    /** Pending steps for current user as approver + as delegate (substitute) of others. */
    @Transactional(readOnly = true)
    public List<ApprovalStepResponse> getPendingSteps(String email) {
        if (email == null || email.isBlank()) return List.of();
        User current = userRepository.findByEmail(email).orElse(null);
        if (current == null) return List.of();

        List<ApprovalStep> stepsAsApprover = stepRepository.findPendingByApproverAndActiveRequestNative(
            current.getId(), StepStatus.PENDING.name(), RequestStatus.PENDING.name());

        java.util.List<UUID> delegatorIds = delegationService.findActiveDelegationsForDelegate(current, LocalDateTime.now())
            .stream()
            .map(d -> d.getDelegator().getId())
            .distinct()
            .toList();
        List<ApprovalStep> stepsAsDelegate = delegatorIds.isEmpty()
            ? List.of()
            : stepRepository.findPendingByApproverIdInAndActiveRequest(
                delegatorIds, StepStatus.PENDING, RequestStatus.PENDING);

        LinkedHashSet<UUID> seen = new LinkedHashSet<>();
        List<ApprovalStepResponse> out = new ArrayList<>();
        for (ApprovalStep s : stepsAsApprover) {
            if (seen.add(s.getId())) out.add(toResponse(s));
        }
        for (ApprovalStep s : stepsAsDelegate) {
            if (seen.add(s.getId())) out.add(toResponse(s));
        }
        return out;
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
        res.setActedAt(step.getActedAt());
        res.setNote(step.getNote());
        res.setActionComment(step.getActionComment());
        return res;
    }
}
