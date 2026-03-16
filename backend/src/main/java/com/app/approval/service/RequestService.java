package com.app.approval.service;

import com.app.approval.dto.request.AssignApproverDTO;
import com.app.approval.dto.request.CreateRequestDTO;
import com.app.approval.dto.request.RejectRequestDTO;
import com.app.approval.dto.response.RequestResponse;
import com.app.approval.dto.response.RequestStatsResponse;
import com.app.approval.dto.response.RequestStatsByRangeResponse;
import com.app.approval.entity.*;
import com.app.approval.entity.enums.*;
import com.app.approval.exception.BadRequestException;
import com.app.approval.exception.ForbiddenException;
import com.app.approval.exception.ResourceNotFoundException;
import com.app.approval.realtime.RealtimeWebSocketHandler;
import com.app.approval.repository.*;
import com.app.approval.util.ProfanityValidator;
import com.app.approval.util.ValidateInput;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * RequestService - xu ly toan bo business logic lien quan den Request.
 *
 * WORKFLOW (luong nghiep vu thuc te):
 *   1. Requester tao request -> status = DRAFT
 *   2. Requester co the gan approvers thu cong (neu chua co workflow template)
 *   3. Requester submit request -> status = PENDING
 *      (he thong tu apply workflow template neu co, hoac dung approvers da gan)
 *   4. Approver thay request trong danh sach cho duyet
 *   5. Approver duyet tung step -> all steps APPROVED -> request = APPROVED
 *   6. Approver reject bat ky step -> request = REJECTED
 *
 * BUGS DA FIX:
 *   - Xoa duplicate injection approvalStepRepository + stepRepository
 *   - Request tao ra voi DRAFT thay vi PENDING
 *   - Them submit() de chuyen DRAFT -> PENDING
 *   - @Transactional chi tren public methods (private methods Spring AOP bo qua)
 *   - approveRequest gio co auditHashService.computeAndSetHashes() nhu rejectRequest
 *   - assignApprover validate role cua approver
 *   - Backend validation cho dates (khong chi rely vao frontend)
 */
@Service
public class RequestService {

    private static final Logger log = LoggerFactory.getLogger(RequestService.class);

    private final UserRepository userRepository;
    private final ApprovalStepRepository stepRepository;
    private final ApprovalActionRepository actionRepository;
    private final RequestRepository requestRepository;
    private final WorkflowTemplateRepository workflowTemplateRepository;
    private final WorkflowTemplateStepRepository workflowTemplateStepRepository;
    private final DepartmentRepository departmentRepository;
    private final AuditHashService auditHashService;
    private final AuditLogService auditLogService;
    private final RealtimeWebSocketHandler realtimeWebSocketHandler;

    public RequestService(
        UserRepository userRepository,
        ApprovalStepRepository stepRepository,
        ApprovalActionRepository actionRepository,
        RequestRepository requestRepository,
        WorkflowTemplateRepository workflowTemplateRepository,
        WorkflowTemplateStepRepository workflowTemplateStepRepository,
        DepartmentRepository departmentRepository,
        AuditHashService auditHashService,
        AuditLogService auditLogService,
        RealtimeWebSocketHandler realtimeWebSocketHandler
    ) {
        this.userRepository = userRepository;
        this.stepRepository = stepRepository;
        this.actionRepository = actionRepository;
        this.requestRepository = requestRepository;
        this.workflowTemplateRepository = workflowTemplateRepository;
        this.workflowTemplateStepRepository = workflowTemplateStepRepository;
        this.departmentRepository = departmentRepository;
        this.auditHashService = auditHashService;
        this.auditLogService = auditLogService;
        this.realtimeWebSocketHandler = realtimeWebSocketHandler;
    }

    // ========== CREATE ==========

    @Transactional
    public RequestResponse create(CreateRequestDTO dto, String creatorEmail) {
        User creator = findUserByEmail(creatorEmail);

        ProfanityValidator.validateClean("title", dto.getTitle());
        ProfanityValidator.validateClean("description", dto.getDescription());
        ValidateInput.validateNoHtml("title", dto.getTitle());
        ValidateInput.validateNoHtml("description", dto.getDescription());
        validateRequestDates(dto);
        validateLeaveNoOverlap(creator.getId(), dto.getFromDate(), dto.getToDate(), null, dto.getRequestType());

        Request request = new Request();
        request.setTitle(dto.getTitle());
        request.setDescription(dto.getDescription());
        request.setRequestType(dto.getRequestType().trim());
        request.setStatus(RequestStatus.DRAFT);
        request.setCreatedBy(creator);
        // Nếu không có deadline thì mặc định sau 3 ngày (sau 3 ngày chưa phản hồi sẽ auto reject)
        request.setDeadline(dto.getDeadline() != null ? dto.getDeadline() : LocalDateTime.now().plusDays(3));
        request.setFromDate(dto.getFromDate());
        request.setToDate(dto.getToDate());
        request.setLeaveType(dto.getLeaveType());
        request.setOvertimeStart(dto.getOvertimeStart());
        request.setOvertimeEnd(dto.getOvertimeEnd());
        request.setDepartment(dto.getDepartment() != null && !dto.getDepartment().isBlank() ? dto.getDepartment().trim() : null);
        request.setMinAmount(dto.getMinAmount());
        request.setMaxAmount(dto.getMaxAmount());

        Request saved = requestRepository.save(request);
        // Khi requestType=OTHER và có workflowTemplateId: áp đúng workflow đó (nhiều OTHER cùng department).
        if (dto.getWorkflowTemplateId() != null && "OTHER".equalsIgnoreCase(saved.getRequestType().trim())) {
            applyOtherWorkflowTemplate(saved, dto.getWorkflowTemplateId(), creator);
        } else {
            applyWorkflowTemplateIfExists(saved, creator);
        }
        auditLogService.logRequestCreate(creatorEmail, saved.getId().toString(), saved.getTitle(), saved.getRequestType());
        log.info("Request created (DRAFT): {} by {}", saved.getId(), creatorEmail);
        return toResponse(saved);
    }

    /**
     * Submit request: DRAFT -> PENDING.
     * He thong tu dong ap workflow template neu co.
     * Chi creator moi duoc submit.
     */
    @Transactional
    public RequestResponse submit(UUID requestId, String currentUserEmail) {
        Request request = findRequestById(requestId);
        User creator = findUserByEmail(currentUserEmail);

        if (!request.getCreatedBy().getEmail().equals(currentUserEmail)) {
            throw new ForbiddenException("Only the creator can submit this request");
        }
        if (request.getStatus() != RequestStatus.DRAFT) {
            throw new BadRequestException("Only DRAFT requests can be submitted");
        }

        applyWorkflowTemplateIfExists(request, creator);

        // Nếu không có workflow match → tạo 1 step mặc định cho trưởng bộ phận/approver phòng ban
        if (stepRepository.findByRequest(request).isEmpty()) {
            createFallbackApprovalStep(request, creator);
            if (stepRepository.findByRequest(request).isEmpty()) {
                throw new BadRequestException("Không tìm thấy người duyệt phù hợp cho yêu cầu này");
            }
        }

        request.setStatus(RequestStatus.PENDING);
        requestRepository.save(request);

        auditLogService.logRequestSubmit(currentUserEmail, requestId.toString(), request.getTitle());
        log.info("Request submitted (DRAFT->PENDING): {} by {}", requestId, currentUserEmail);
        realtimeWebSocketHandler.broadcast(Map.of(
            "type", "request_submitted",
            "requestId", requestId.toString()
        ));
        return toResponse(request);
    }

    /**
     * Tạo 1 bước duyệt fallback khi không match workflow template nào.
     * Ưu tiên:
     *  - APPROVER trong phòng ban của request/creator
     *  - nếu không có thì ADMIN trong phòng ban
     *  - nếu vẫn không có thì ADMIN bất kỳ.
     */
    private void createFallbackApprovalStep(Request request, User creator) {
        String deptCode = request.getDepartment() != null && !request.getDepartment().isBlank()
            ? request.getDepartment().trim()
            : (creator != null && creator.getDepartment() != null ? creator.getDepartment().getCode() : null);

        java.util.UUID deptId = null;
        if (deptCode != null && !deptCode.isBlank()) {
            deptId = departmentRepository.findByCodeIgnoreCase(deptCode)
                .map(com.app.approval.entity.Department::getId)
                .orElse(null);
        }

        User approver = null;
        if (deptId != null) {
            // 1) APPROVER trong phòng ban
            java.util.List<User> approvers = userRepository.findByRoleInAndActiveAndDepartment_Id(
                java.util.List.of(RoleType.APPROVER), true, deptId);
            if (!approvers.isEmpty()) {
                approver = approvers.get(0);
            }
            // 2) ADMIN trong phòng ban
            if (approver == null) {
                java.util.List<User> adminsInDept = userRepository.findByRoleInAndActiveAndDepartment_Id(
                    java.util.List.of(RoleType.ADMIN), true, deptId);
                if (!adminsInDept.isEmpty()) {
                    approver = adminsInDept.get(0);
                }
            }
        }
        // 3) ADMIN bất kỳ
        if (approver == null) {
            java.util.List<User> admins = userRepository.findByRoleInAndActive(
                java.util.List.of(RoleType.ADMIN), true);
            if (!admins.isEmpty()) {
                approver = admins.get(0);
            }
        }

        if (approver != null && approver.canApprove() && Boolean.TRUE.equals(approver.getActive())) {
            ApprovalStep step = new ApprovalStep();
            step.setRequest(request);
            step.setApprover(approver);
            step.setStepOrder(1);
            step.setStatus(StepStatus.PENDING);
            stepRepository.save(step);
        }
    }

    // ========== READ ==========

    @Transactional(readOnly = true)
    public Page<RequestResponse> findAll(int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return requestRepository.findByDeletedAtIsNull(pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<RequestResponse> findMyRequests(String email, int page, int size) {
        User user = findUserByEmail(email);
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return requestRepository.findByCreatedByAndDeletedAtIsNull(user, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public long countMyPending(String email) {
        User user = findUserByEmail(email);
        return requestRepository.countByCreatedByAndStatusAndDeletedAtIsNull(user, RequestStatus.PENDING);
    }

    @Transactional(readOnly = true)
    public RequestResponse findById(UUID id, String currentUserEmail) {
        Request request = findRequestById(id);
        if (currentUserEmail == null || currentUserEmail.isBlank()) {
            throw new ForbiddenException("Authentication required");
        }
        User user = findUserByEmail(currentUserEmail);
        checkViewPermission(request, user);
        auditLogService.logRequestView(currentUserEmail, id.toString(), request.getTitle());
        return toResponse(request);
    }

    @Transactional(readOnly = true)
    public Page<RequestResponse> search(String keyword, String createdByEmail, String status,
                                        String requestType, String createdFrom, String createdTo,
                                        String approvedFrom, String approvedTo, Pageable pageable, String currentUserEmail) {
        String departmentCode = null;
        if (createdByEmail == null && currentUserEmail != null && !currentUserEmail.isBlank()) {
            User user = findUserByEmail(currentUserEmail);
            if (user.isAdmin() && !user.isSuperAdmin() && user.getDepartment() != null && user.getDepartment().getCode() != null) {
                departmentCode = user.getDepartment().getCode().trim();
            }
        }
        Specification<Request> spec = buildSearchSpec(keyword, createdByEmail, status, requestType, departmentCode,
            createdFrom, createdTo, approvedFrom, approvedTo);
        if (pageable.getSort().isUnsorted()) {
            pageable = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(),
                Sort.by("createdAt").descending());
        }
        return requestRepository.findAll(spec, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public RequestStatsResponse getStats() {
        return new RequestStatsResponse(
            requestRepository.countByStatusAndDeletedAtIsNull(RequestStatus.PENDING),
            requestRepository.countByStatusAndDeletedAtIsNull(RequestStatus.APPROVED),
            requestRepository.countByStatusAndDeletedAtIsNull(RequestStatus.REJECTED)
        );
    }

    @Transactional(readOnly = true)
    public RequestStatsByRangeResponse getStatsByRange() {
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime startOfToday = now.toLocalDate().atStartOfDay();
        return new RequestStatsByRangeResponse(
            requestRepository.countByStatusAndDeletedAtIsNullAndCreatedAtBetween(
                RequestStatus.PENDING, startOfToday, now),
            requestRepository.countByStatusAndDeletedAtIsNullAndCreatedAtBetween(
                RequestStatus.PENDING, startOfToday.minusDays(3), now),
            requestRepository.countByStatusAndDeletedAtIsNullAndCreatedAtBetween(
                RequestStatus.PENDING, startOfToday.minusDays(7), now),
            requestRepository.countByStatusAndDeletedAtIsNullAndCreatedAtBetween(
                RequestStatus.PENDING, startOfToday.minusDays(30), now)
        );
    }

    @Transactional(readOnly = true)
    public List<RequestResponse> findNearDeadline(int days, String createdByEmail, String currentUserEmail) {
        if (currentUserEmail == null || currentUserEmail.isBlank()) {
            throw new ForbiddenException("Authentication required");
        }
        LocalDateTime now = LocalDateTime.now();
        LocalDateTime to = now.plusDays(days);

        if (createdByEmail != null && !createdByEmail.isBlank()) {
            return requestRepository
                .findNearDeadlineByStatusAndCreator(RequestStatus.PENDING.name(), createdByEmail, now, to)
                .stream().map(this::toResponse).toList();
        }

        User user = findUserByEmail(currentUserEmail);
        if (!user.isAdmin()) {
            throw new ForbiddenException("Only ADMIN can view all near-deadline requests");
        }
        // Admin tổng: xem tất cả. Admin phòng: chỉ request thuộc phòng mình.
        if (user.isSuperAdmin()) {
            return requestRepository
                .findNearDeadlineByStatus(RequestStatus.PENDING.name(), now, to)
                .stream().map(this::toResponse).toList();
        }
        if (user.getDepartment() == null || user.getDepartment().getCode() == null) {
            return java.util.Collections.emptyList();
        }
        return requestRepository
            .findNearDeadlineByStatusAndDepartment(RequestStatus.PENDING.name(), user.getDepartment().getCode().trim(), now, to)
            .stream().map(this::toResponse).toList();
    }

    // ========== UPDATE ==========

    @Transactional
    public RequestResponse update(UUID id, CreateRequestDTO dto, String currentUserEmail) {
        Request request = findRequestById(id);
        User actor = userRepository.findByEmail(currentUserEmail).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        boolean isCreator = request.getCreatedBy() != null && request.getCreatedBy().getEmail().equals(currentUserEmail);
        if (!isCreator && !actor.isAdmin()) {
            throw new ForbiddenException("You do not have permission to edit this request");
        }
        if (request.getStatus() != RequestStatus.PENDING && request.getStatus() != RequestStatus.DRAFT) {
            throw new BadRequestException("Only DRAFT or PENDING requests can be edited");
        }
        boolean anyStepActed = stepRepository.findByRequest(request).stream()
            .anyMatch(s -> s.getStatus() == StepStatus.APPROVED || s.getStatus() == StepStatus.REJECTED);
        if (anyStepActed) {
            throw new BadRequestException("Request cannot be edited after an approver has already acted");
        }

        ProfanityValidator.validateClean("title", dto.getTitle());
        ProfanityValidator.validateClean("description", dto.getDescription());
        ValidateInput.validateNoHtml("title", dto.getTitle());
        ValidateInput.validateNoHtml("description", dto.getDescription());
        validateRequestDates(dto);
        if ("LEAVE".equalsIgnoreCase(dto.getRequestType())) {
            validateLeaveNoOverlap(request.getCreatedBy().getId(), dto.getFromDate(), dto.getToDate(), id, dto.getRequestType());
        }

        String oldDept = request.getDepartment();
        var oldType = request.getRequestType();
        request.setTitle(dto.getTitle());
        request.setDescription(dto.getDescription());
        request.setRequestType(dto.getRequestType().trim());
        request.setDeadline(dto.getDeadline() != null ? dto.getDeadline() : LocalDateTime.now().plusDays(3));
        request.setFromDate(dto.getFromDate());
        request.setToDate(dto.getToDate());
        request.setLeaveType(dto.getLeaveType());
        request.setOvertimeStart(dto.getOvertimeStart());
        request.setOvertimeEnd(dto.getOvertimeEnd());
        request.setDepartment(dto.getDepartment() != null && !dto.getDepartment().isBlank() ? dto.getDepartment().trim() : null);
        request.setMinAmount(dto.getMinAmount());
        request.setMaxAmount(dto.getMaxAmount());

        Request saved = requestRepository.save(request);
        boolean deptOrTypeChanged = !java.util.Objects.equals(
            dto.getDepartment() != null && !dto.getDepartment().isBlank() ? dto.getDepartment().trim() : null, oldDept)
            || !java.util.Objects.equals(dto.getRequestType(), oldType);
        if (deptOrTypeChanged) {
            stepRepository.findByRequest(saved).stream()
                .filter(s -> s.getStatus() == StepStatus.PENDING)
                .forEach(stepRepository::delete);
            saved.setWorkflowTemplate(null);
            requestRepository.save(saved);
            User creator = saved.getCreatedBy();
            if (dto.getWorkflowTemplateId() != null && "OTHER".equalsIgnoreCase(saved.getRequestType().trim())) {
                applyOtherWorkflowTemplate(saved, dto.getWorkflowTemplateId(), creator);
            } else {
                applyWorkflowTemplateIfExists(saved, creator);
            }
        }
        String details = String.format("title=%s, requestType=%s, department=%s, deadline/fromDate/toDate/leaveType/overtime",
            saved.getTitle(), saved.getRequestType(), saved.getDepartment());
        auditLogService.logRequestUpdate(currentUserEmail, id.toString(), details);
        return toResponse(requestRepository.findById(id).orElse(saved));
    }

    // ========== DELETE ==========

    @Transactional
    public void delete(UUID id, String currentUserEmail) {
        Request request = findRequestById(id);
        User actor = userRepository.findByEmail(currentUserEmail).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        boolean isCreator = request.getCreatedBy() != null && request.getCreatedBy().getEmail().equals(currentUserEmail);
        if (!isCreator && !actor.isAdmin()) {
            throw new ForbiddenException("You do not have permission to delete this request");
        }
        if (request.getStatus() != RequestStatus.PENDING && request.getStatus() != RequestStatus.DRAFT) {
            throw new BadRequestException("Only DRAFT or PENDING requests can be deleted");
        }
        boolean anyStepActed = stepRepository.findByRequest(request).stream()
            .anyMatch(s -> s.getStatus() == StepStatus.APPROVED || s.getStatus() == StepStatus.REJECTED);
        if (anyStepActed) {
            throw new BadRequestException("Request cannot be deleted after an approver has already acted");
        }

        auditLogService.logRequestWithdraw(currentUserEmail, id.toString(), request.getTitle());
        request.setStatus(RequestStatus.WITHDRAWN);
        request.setDeletedAt(LocalDateTime.now());
        requestRepository.save(request);
    }

    /**
     * Xóa (soft-delete) các request có request_type không thuộc LEAVE, OVERTIME, EXPENSE, OTHER.
     * Chỉ admin tổng (superAdmin) mới được gọi.
     */
    @Transactional
    public int deleteRequestsWithInvalidRequestType(String adminEmail) {
        User admin = userRepository.findByEmail(adminEmail).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!admin.isSuperAdmin()) {
            throw new ForbiddenException("Only super admin can cleanup requests with invalid request types");
        }
        java.util.List<Request> list = requestRepository.findByDeletedAtIsNullAndRequestTypeNotInAllowed();
        LocalDateTime now = LocalDateTime.now();
        for (Request r : list) {
            r.setDeletedAt(now);
            requestRepository.save(r);
        }
        if (!list.isEmpty()) {
            log.info("Cleanup invalid request types: {} request(s) soft-deleted by {}", list.size(), adminEmail);
        }
        return list.size();
    }

    /**
     * Khi admin ngưng workflow: request đang dùng workflow đó (DRAFT/PENDING) được chuyển sang
     * duyệt bởi admin phòng hoặc admin tổng (fallback: APPROVER/ADMIN trong phòng, không có thì ADMIN bất kỳ).
     */
    @Transactional
    public void reassignRequestsFromDeactivatedWorkflow(UUID workflowId) {
        List<Request> requests = requestRepository.findByWorkflowTemplate_IdAndStatusInAndDeletedAtIsNull(
            workflowId, List.of(RequestStatus.DRAFT, RequestStatus.PENDING));
        for (Request r : requests) {
            stepRepository.findByRequest(r).forEach(stepRepository::delete);
            r.setWorkflowTemplate(null);
            requestRepository.save(r);
            createFallbackApprovalStep(r, r.getCreatedBy());
        }
        if (!requests.isEmpty()) {
            log.info("Reassigned {} request(s) from deactivated workflow {} to fallback approver", requests.size(), workflowId);
        }
    }

    // ========== APPROVAL ==========

    /**
     * Gan nguoi duyet cho request.
     * BUG FIX: kiem tra approver phai co role APPROVER hoac ADMIN.
     */
    @Transactional
    public RequestResponse assignApprover(UUID requestId, AssignApproverDTO dto, String actorEmail) {
        Request request = findRequestById(requestId);
        User actor = findUserByEmail(actorEmail);

        boolean isCreator = request.getCreatedBy() != null
            && request.getCreatedBy().getEmail().equals(actorEmail);

        if (!actor.isAdmin() && !isCreator) {
            throw new ForbiddenException("Only ADMIN or the creator can assign approvers");
        }
        if (hasProcessedStep(request)) {
            throw new BadRequestException("Cannot assign approvers after steps have been processed");
        }

        User approver = userRepository.findByEmail(dto.getApproverEmail())
            .orElseThrow(() -> new ResourceNotFoundException("Approver not found: " + dto.getApproverEmail()));

        if (!approver.canApprove()) {
            throw new BadRequestException("User " + dto.getApproverEmail() + " does not have approver permission");
        }
        if (!Boolean.TRUE.equals(approver.getActive())) {
            throw new BadRequestException("Approver " + dto.getApproverEmail() + " is inactive");
        }
        if (request.getCreatedBy() != null && request.getCreatedBy().getId().equals(approver.getId())) {
            throw new BadRequestException("Creator cannot be assigned as approver of their own request");
        }

        // Upsert behavior: if stepOrder already exists, reassign approver.
        // This matches UI behavior where user "selects" an approver for step 1/2/...
        ApprovalStep step = stepRepository
            .findFirstByRequestAndStepOrder(request, dto.getStepOrder())
            .orElse(null);

        if (step == null) {
            step = new ApprovalStep();
            step.setRequest(request);
            step.setStepOrder(dto.getStepOrder());
            step.setStatus(StepStatus.PENDING);
        } else {
            // Since we blocked processed steps above, this is safe.
            step.setStatus(StepStatus.PENDING);
            step.setActedAt(null);
        }

        step.setApprover(approver);
        stepRepository.save(step);

        auditLogService.logRequestAddStep(actorEmail, requestId.toString(), request.getTitle(),
            dto.getApproverEmail(), dto.getStepOrder(), null);
        return toResponse(request);
    }

    /**
     * Approver duyet request.
     * BUG FIX: them auditHashService.computeAndSetHashes() nhu rejectRequest.
     */
    @Transactional
    public RequestResponse approveRequest(UUID requestId, String approverEmail) {
        Request request = findRequestById(requestId);
        User approver = findUserByEmail(approverEmail);

        ApprovalStep step = stepRepository
            .findByRequestAndApproverAndStatus(request, approver, StepStatus.PENDING)
            .orElseThrow(() -> new ForbiddenException("No pending step found for this approver on this request"));

        ApprovalAction action = new ApprovalAction();
        action.setStep(step);
        action.setUser(approver);
        action.setAction(Action.APPROVE);
        auditHashService.computeAndSetHashes(action);
        actionRepository.save(action);

        step.setStatus(StepStatus.APPROVED);
        step.setActedAt(LocalDateTime.now());
        stepRepository.save(step);

        auditLogService.logApprovalAction(approverEmail, "APPROVE", requestId.toString(), step.getId().toString(),
            null, request.getTitle(), step.getStepOrder(), approver.getEmail());

        advanceWorkflow(request, step.getStepOrder());
        return toResponse(request);
    }

    @Transactional
    public RequestResponse rejectRequest(UUID requestId, RejectRequestDTO dto, String approverEmail) {
        Request request = findRequestById(requestId);
        User approver = findUserByEmail(approverEmail);

        ApprovalStep step = stepRepository
            .findByRequestAndApproverAndStatus(request, approver, StepStatus.PENDING)
            .orElseThrow(() -> new ForbiddenException("No pending step found for this approver on this request"));

        ApprovalAction action = new ApprovalAction();
        action.setStep(step);
        action.setUser(approver);
        action.setAction(Action.REJECT);
        action.setComment(dto.getReason());
        auditHashService.computeAndSetHashes(action);
        actionRepository.save(action);

        step.setStatus(StepStatus.REJECTED);
        step.setActedAt(LocalDateTime.now());
        stepRepository.save(step);

        auditLogService.logApprovalAction(approverEmail, "REJECT", requestId.toString(), step.getId().toString(),
            dto.getReason(), request.getTitle(), step.getStepOrder(), approver.getEmail());

        // Skip all subsequent WAITING steps
        stepRepository.findByRequestOrderByStepOrderAsc(request).stream()
            .filter(s -> s.getStatus() == StepStatus.WAITING)
            .forEach(s -> {
                s.setStatus(StepStatus.SKIPPED);
                stepRepository.save(s);
            });

        request.setStatus(RequestStatus.REJECTED);
        requestRepository.save(request);
        return toResponse(request);
    }

    /**
     * Auto-reject PENDING requests that have passed their deadline (no response within deadline).
     * Called by EscalationService cron.
     */
    @Transactional
    public int autoRejectOverdueRequests() {
        java.util.List<Request> overdue = requestRepository.findByStatusAndDeletedAtIsNullAndDeadlineIsNotNullAndDeadlineBefore(
            RequestStatus.PENDING, LocalDateTime.now());
        for (Request request : overdue) {
            java.util.List<ApprovalStep> pendingSteps = stepRepository.findByRequestAndStatus(request, StepStatus.PENDING);
            if (pendingSteps.isEmpty()) continue;
            ApprovalStep first = pendingSteps.stream().min(java.util.Comparator.comparingInt(ApprovalStep::getStepOrder)).orElse(pendingSteps.get(0));
            ApprovalAction action = new ApprovalAction();
            action.setStep(first);
            action.setUser(first.getApprover());
            action.setAction(Action.REJECT);
            action.setComment("Auto-rejected: no response within deadline.");
            auditHashService.computeAndSetHashes(action);
            actionRepository.save(action);
            first.setStatus(StepStatus.REJECTED);
            first.setActedAt(LocalDateTime.now());
            stepRepository.save(first);
            // Skip remaining WAITING steps
            stepRepository.findByRequestAndStatus(request, StepStatus.WAITING)
                .forEach(s -> { s.setStatus(StepStatus.SKIPPED); stepRepository.save(s); });
            request.setStatus(RequestStatus.REJECTED);
            requestRepository.save(request);
            log.info("Auto-rejected request {} (deadline passed)", request.getId());
        }
        return overdue.size();
    }

    @Transactional(readOnly = true)
    public Page<RequestResponse> findPendingApprovals(String email, int page, int size) {
        User approver = findUserByEmail(email);
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        return stepRepository.findByApproverAndStatus(approver, StepStatus.PENDING, pageable)
            .map(step -> toResponse(step.getRequest()));
    }

    // ========== MAPPER ==========

    public RequestResponse toResponse(Request request) {
        RequestResponse res = new RequestResponse();
        res.setId(request.getId());
        res.setTitle(request.getTitle());
        res.setDescription(request.getDescription());
        res.setStatus(request.getStatus());
        res.setRequestType(request.getRequestType());
        res.setCreatedByName(request.getCreatedBy() != null ? request.getCreatedBy().getFullName() : null);
        res.setCreatedByEmail(request.getCreatedBy() != null ? request.getCreatedBy().getEmail() : null);
        res.setCreatedAt(request.getCreatedAt());
        res.setApprovedAt(request.getApprovedAt());
        res.setUpdatedAt(request.getUpdatedAt());
        res.setDeadline(request.getDeadline());
        res.setFromDate(request.getFromDate());
        res.setToDate(request.getToDate());
        res.setLeaveType(request.getLeaveType());
        res.setOvertimeStart(request.getOvertimeStart());
        res.setOvertimeEnd(request.getOvertimeEnd());
        res.setDepartment(request.getDepartment());
        res.setMinAmount(request.getMinAmount());
        res.setMaxAmount(request.getMaxAmount());
        res.setWorkflowTemplateId(request.getWorkflowTemplate() != null ? request.getWorkflowTemplate().getId() : null);
        return res;
    }

    // ========== PRIVATE HELPERS ==========

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }

    private Request findRequestById(UUID id) {
        return requestRepository.findByIdAndDeletedAtIsNullWithCreator(id)
            .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + id));
    }

    private boolean hasProcessedStep(Request request) {
        // WAITING is not "processed" — only APPROVED/REJECTED/SKIPPED count
        return stepRepository.findByRequest(request).stream()
            .anyMatch(s -> s.getStatus() == StepStatus.APPROVED
                || s.getStatus() == StepStatus.REJECTED
                || s.getStatus() == StepStatus.SKIPPED);
    }

    private void checkViewPermission(Request request, User user) {
        boolean isCreator = request.getCreatedBy() != null
            && request.getCreatedBy().getEmail().equals(user.getEmail());
        boolean isApprover = stepRepository.findByRequest(request).stream()
            .anyMatch(s -> s.getApprover() != null && s.getApprover().getEmail().equals(user.getEmail()));
        if (isCreator || isApprover) return;
        if (!user.isAdmin()) {
            throw new ForbiddenException("You do not have permission to view this request");
        }
        // Admin phòng: chỉ xem request thuộc phòng mình. Admin tổng (superAdmin) xem tất cả.
        if (!user.isSuperAdmin() && user.getDepartment() != null) {
            String reqDept = request.getDepartment() != null ? request.getDepartment().trim() : "";
            String userDept = user.getDepartment().getCode() != null ? user.getDepartment().getCode().trim() : "";
            if (!userDept.equalsIgnoreCase(reqDept)) {
                throw new ForbiddenException("You do not have permission to view this request (different department)");
            }
        }
    }

    /**
     * Sau khi một step được APPROVED: kích hoạt step WAITING tiếp theo hoặc đóng request.
     *
     * Logic:
     * 1. Tìm step WAITING có step_order nhỏ nhất (step tiếp theo trong queue).
     * 2. Nếu tìm thấy → set PENDING (kích hoạt).
     * 3. Nếu không còn WAITING → tất cả active steps đã APPROVED → request = APPROVED.
     */
    private void advanceWorkflow(Request request, int justApprovedOrder) {
        List<ApprovalStep> allSteps = stepRepository.findByRequestOrderByStepOrderAsc(request);

        // Tìm WAITING step kế tiếp (step_order > vừa approve)
        allSteps.stream()
            .filter(s -> s.getStatus() == StepStatus.WAITING && s.getStepOrder() > justApprovedOrder)
            .min(java.util.Comparator.comparingInt(ApprovalStep::getStepOrder))
            .ifPresentOrElse(
                next -> {
                    next.setStatus(StepStatus.PENDING);
                    stepRepository.save(next);
                },
                () -> {
                    // Không còn WAITING step → request hoàn tất nếu tất cả active steps đều APPROVED
                    boolean allDone = allSteps.stream()
                        .filter(s -> s.getStatus() != StepStatus.SKIPPED && s.getStatus() != StepStatus.WAITING)
                        .allMatch(s -> s.getStatus() == StepStatus.APPROVED);
                    if (allDone) {
                        request.setStatus(RequestStatus.APPROVED);
                        request.setApprovedAt(LocalDateTime.now());
                        requestRepository.save(request);
                    }
                }
            );
    }

    private void applyWorkflowTemplateIfExists(Request request, User creator) {
        try {
            if (request.getWorkflowTemplate() != null) return;
            String dept = (request.getDepartment() != null && !request.getDepartment().isBlank())
                ? request.getDepartment().trim() : (creator != null && creator.getDepartment() != null ? creator.getDepartment().getCode() : null);
            if (dept == null || dept.isBlank() || request.getRequestType() == null || request.getRequestType().isBlank()) return;

            workflowTemplateRepository
                .findFirstByDepartmentIgnoreCaseAndRequestTypeIgnoreCaseAndStatusOrderByUpdatedAtDesc(
                    dept.trim(), request.getRequestType().trim(), WorkflowStatus.APPROVED)
                .ifPresent(tpl -> {
                    applyWorkflowSteps(request, tpl);
                    request.setWorkflowTemplate(tpl);
                    requestRepository.save(request);
                });
        } catch (Exception e) {
            log.warn("Could not apply workflow template for request {}: {}", request.getId(), e.getMessage());
        }
    }

    /** Áp workflow khi requestType=OTHER và client gửi workflowTemplateId (nhiều OTHER cùng department). */
    private void applyOtherWorkflowTemplate(Request request, java.util.UUID workflowTemplateId, User creator) {
        WorkflowTemplate tpl = workflowTemplateRepository.findById(workflowTemplateId)
            .orElseThrow(() -> new BadRequestException("Workflow template not found: " + workflowTemplateId));
        if (tpl.getStatus() != WorkflowStatus.APPROVED) {
            throw new BadRequestException("Workflow must be APPROVED");
        }
        if (!"OTHER".equalsIgnoreCase(tpl.getRequestType() != null ? tpl.getRequestType().trim() : "")) {
            throw new BadRequestException("Workflow must have requestType=OTHER");
        }
        String reqDept = request.getDepartment() != null && !request.getDepartment().isBlank() ? request.getDepartment().trim() : null;
        String tplDept = tpl.getDepartment() != null && !tpl.getDepartment().isBlank() ? tpl.getDepartment().trim() : null;
        if (reqDept == null || tplDept == null || !reqDept.equalsIgnoreCase(tplDept)) {
            throw new BadRequestException("Workflow department does not match request department");
        }
        applyWorkflowSteps(request, tpl);
        request.setWorkflowTemplate(tpl);
        requestRepository.save(request);
    }

    private void applyWorkflowSteps(Request request, WorkflowTemplate template) {
        List<WorkflowTemplateStep> templateSteps = workflowTemplateStepRepository
            .findByTemplateOrderByStepOrderAscWithDepartment(template);
        if (templateSteps == null || templateSteps.isEmpty()) return;
        if (!stepRepository.findByRequest(request).isEmpty()) return;

        String deptCode = request.getDepartment() != null && !request.getDepartment().isBlank()
            ? request.getDepartment().trim() : null;

        boolean firstStep = true;
        int stepOrder = 1;
        for (WorkflowTemplateStep ts : templateSteps) {
            User approver = resolveApprover(ts, deptCode);
            if (approver != null && approver.canApprove() && Boolean.TRUE.equals(approver.getActive())) {
                ApprovalStep step = new ApprovalStep();
                step.setRequest(request);
                step.setApprover(approver);
                step.setStepOrder(stepOrder++);
                step.setStatus(firstStep ? StepStatus.PENDING : StepStatus.WAITING);
                step.setNote(ts.getNote());
                stepRepository.save(step);
                firstStep = false;
            } else {
                java.util.UUID stepDeptId = ts.getDepartment() != null ? ts.getDepartment().getId() : null;
                log.warn("Workflow step {} (approverType={}, stepDepartmentId={}) could not resolve approver for request {} (requestDept={}). " +
                    "Ensure step has department set for DEPARTMENT_HEAD and there is an active APPROVER/ADMIN in that department.",
                    ts.getStepOrder(), ts.getApproverType(), stepDeptId, request.getId(), deptCode);
            }
        }
    }

    /**
     * Resolve approver từ WorkflowTemplateStep.
     * - USER           → lookup by email
     * - ROLE           → first active user with that RoleType in dept (fallback: any dept)
     * - MANAGER        → first active APPROVER in dept
     * - DEPARTMENT_HEAD → first active ADMIN in dept, fallback first ADMIN anywhere
     */
    private User resolveApprover(WorkflowTemplateStep ts, String deptCode) {
        ApproverType type = ts.getApproverType() != null ? ts.getApproverType() : ApproverType.USER;
        String value = ts.getApproverValue() != null ? ts.getApproverValue().trim() : "";
        java.util.UUID stepDeptId = ts.getDepartment() != null ? ts.getDepartment().getId() : null;

        switch (type) {
            case USER: {
                if (!value.isBlank()) {
                    return userRepository.findByEmail(value).orElse(null);
                }
                if (stepDeptId != null) {
                    List<User> approvers = userRepository.findByRoleInAndActiveAndDepartment_Id(
                        List.of(RoleType.APPROVER), true, stepDeptId);
                    if (!approvers.isEmpty()) {
                        return approvers.get(0);
                    }
                }
                return null;
            }
            case ROLE: {
                try {
                    RoleType role = RoleType.valueOf(value.toUpperCase());
                    java.util.UUID deptId = stepDeptId;
                    if (deptId == null && deptCode != null) {
                        deptId = departmentRepository.findByCodeIgnoreCase(deptCode)
                            .map(com.app.approval.entity.Department::getId).orElse(null);
                    }
                    if (deptId != null) {
                        List<User> inDept = userRepository.findByRoleInAndActiveAndDepartment_Id(
                            List.of(role), true, deptId);
                        if (!inDept.isEmpty()) {
                            return inDept.get(0);
                        }
                    }
                    return userRepository.findByRoleAndActive(role, true).stream().findFirst().orElse(null);
                } catch (IllegalArgumentException e) {
                    return null;
                }
            }
            case MANAGER: {
                java.util.UUID deptId = stepDeptId;
                if (deptId == null && deptCode != null) {
                    deptId = departmentRepository.findByCodeIgnoreCase(deptCode)
                        .map(com.app.approval.entity.Department::getId).orElse(null);
                }
                if (deptId != null) {
                    List<User> approvers = userRepository.findByRoleInAndActiveAndDepartment_Id(
                        List.of(RoleType.APPROVER), true, deptId);
                    if (!approvers.isEmpty()) {
                        return approvers.get(0);
                    }
                    List<User> superAdmins = userRepository.findActiveSuperAdmins(RoleType.ADMIN);
                    if (!superAdmins.isEmpty()) {
                        return superAdmins.get(0);
                    }
                }
                return userRepository.findByRoleAndActive(RoleType.APPROVER, true).stream().findFirst().orElse(null);
            }
            case DEPARTMENT_HEAD: {
                java.util.UUID deptId = stepDeptId;
                if (deptId == null && deptCode != null) {
                    deptId = departmentRepository.findByCodeIgnoreCase(deptCode)
                        .map(com.app.approval.entity.Department::getId).orElse(null);
                }
                if (deptId != null) {
                    List<User> admins = userRepository.findByRoleInAndActiveAndDepartment_Id(
                        List.of(RoleType.ADMIN), true, deptId);
                    if (!admins.isEmpty()) {
                        return admins.get(0);
                    }
                    List<User> approvers = userRepository.findByRoleInAndActiveAndDepartment_Id(
                        List.of(RoleType.APPROVER), true, deptId);
                    if (!approvers.isEmpty()) {
                        return approvers.get(0);
                    }
                    List<User> superAdmins = userRepository.findActiveSuperAdmins(RoleType.ADMIN);
                    if (!superAdmins.isEmpty()) {
                        return superAdmins.get(0);
                    }
                }
                User adminAny = userRepository.findByRoleAndActive(RoleType.ADMIN, true).stream().findFirst().orElse(null);
                if (adminAny != null) {
                    return adminAny;
                }
                return userRepository.findByRoleAndActive(RoleType.APPROVER, true).stream().findFirst().orElse(null);
            }
            default:
                return null;
        }
    }

    private void validateRequestDates(CreateRequestDTO dto) {
        if ("LEAVE".equalsIgnoreCase(dto.getRequestType())) {
            if (dto.getFromDate() == null) {
                throw new BadRequestException("From date is required for LEAVE requests");
            }
            if (dto.getToDate() == null) {
                throw new BadRequestException("To date is required for LEAVE requests");
            }
            if (dto.getToDate().isBefore(dto.getFromDate())) {
                throw new BadRequestException("To date must not be before from date");
            }
        }
        if ("OVERTIME".equalsIgnoreCase(dto.getRequestType())) {
            if (dto.getOvertimeStart() == null) {
                throw new BadRequestException("Overtime start time is required");
            }
            if (dto.getOvertimeEnd() == null) {
                throw new BadRequestException("Overtime end time is required");
            }
            if (!dto.getOvertimeEnd().isAfter(dto.getOvertimeStart())) {
                throw new BadRequestException("Overtime end must be after start");
            }
        }
    }

    /**
     * Nghiệp vụ: nghỉ phép (LEAVE) không được trùng ngày với đơn nghỉ phép khác của cùng người (DRAFT/PENDING/APPROVED).
     */
    private void validateLeaveNoOverlap(java.util.UUID userId, LocalDateTime from, LocalDateTime to,
                                        java.util.UUID excludeRequestId, String requestType) {
        if (!"LEAVE".equalsIgnoreCase(requestType) || from == null || to == null) return;
        java.util.List<Request> overlapping = requestRepository.findOverlappingLeaveByUser(userId, from, to, excludeRequestId);
        if (!overlapping.isEmpty()) {
            throw new BadRequestException("Bạn đã có đơn nghỉ phép trùng ngày (đang chờ duyệt hoặc đã duyệt). Vui lòng chọn khoảng ngày khác.");
        }
    }

    private Specification<Request> buildSearchSpec(String keyword, String createdByEmail,
                                                    String status, String requestType, String departmentCode,
                                                    String createdFrom, String createdTo, String approvedFrom, String approvedTo) {
        Specification<Request> spec = (root, q, cb) -> cb.isNull(root.get("deletedAt"));
        if (departmentCode != null && !departmentCode.isBlank()) {
            spec = spec.and((root, q, cb) -> cb.equal(cb.lower(cb.trim(root.get("department"))), departmentCode.toLowerCase()));
        }
        if (keyword != null && !keyword.isBlank()) {
            String pattern = "%" + keyword.toLowerCase() + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                // title & description
                cb.like(cb.lower(root.get("title")), pattern),
                cb.like(cb.lower(cb.coalesce(root.get("description"), "")), pattern),
                // creator name & email
                cb.like(cb.lower(cb.coalesce(root.get("createdBy").get("fullName"), "")), pattern),
                cb.like(cb.lower(cb.coalesce(root.get("createdBy").get("email"), "")), pattern),
                // department
                cb.like(cb.lower(cb.coalesce(root.get("department"), "")), pattern),
                // status & requestType as strings (e.g. DRAFT, PENDING)
                cb.like(cb.lower(root.get("status").as(String.class)), pattern),
                cb.like(cb.lower(root.get("requestType").as(String.class)), pattern)
            ));
        }
        if (createdByEmail != null && !createdByEmail.isBlank()) {
            spec = spec.and((root, q, cb) ->
                cb.equal(root.get("createdBy").get("email"), createdByEmail));
        }
        if (status != null && !status.isBlank()) {
            try {
                RequestStatus rs = RequestStatus.valueOf(status.trim().toUpperCase());
                String code = rs.name();
                spec = spec.and((root, q, cb) ->
                    cb.equal(cb.lower(root.get("status").as(String.class)), code.toLowerCase()));
            } catch (IllegalArgumentException ignored) {
                // ignore invalid status filter
            }
        }
        if (requestType != null && !requestType.isBlank()) {
            String rt = requestType.trim();
            spec = spec.and((root, q, cb) -> cb.equal(cb.lower(root.get("requestType")), rt.toLowerCase()));
        }
        if (createdFrom != null && !createdFrom.isBlank()) {
            try {
                LocalDateTime from = LocalDate.parse(createdFrom.trim()).atStartOfDay();
                spec = spec.and((root, q, cb) -> cb.greaterThanOrEqualTo(root.get("createdAt"), from));
            } catch (Exception ignored) { }
        }
        if (createdTo != null && !createdTo.isBlank()) {
            try {
                LocalDateTime to = LocalDate.parse(createdTo.trim()).atTime(23, 59, 59, 999_999_999);
                spec = spec.and((root, q, cb) -> cb.lessThanOrEqualTo(root.get("createdAt"), to));
            } catch (Exception ignored) { }
        }
        if (approvedFrom != null && !approvedFrom.isBlank()) {
            try {
                LocalDateTime from = LocalDate.parse(approvedFrom.trim()).atStartOfDay();
                spec = spec.and((root, q, cb) -> cb.greaterThanOrEqualTo(root.get("approvedAt"), from));
            } catch (Exception ignored) { }
        }
        if (approvedTo != null && !approvedTo.isBlank()) {
            try {
                LocalDateTime to = LocalDate.parse(approvedTo.trim()).atTime(23, 59, 59, 999_999_999);
                spec = spec.and((root, q, cb) -> cb.lessThanOrEqualTo(root.get("approvedAt"), to));
            } catch (Exception ignored) { }
        }
        return spec;
    }
}
