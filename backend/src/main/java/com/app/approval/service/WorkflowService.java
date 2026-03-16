package com.app.approval.service;

import com.app.approval.dto.request.WorkflowTemplateStepDTO;
import com.app.approval.dto.request.WorkflowTemplateUpsertDTO;
import com.app.approval.dto.response.WorkflowTemplateResponse;
import com.app.approval.dto.response.WorkflowTemplateStepResponse;
import com.app.approval.entity.Department;
import com.app.approval.entity.User;
import com.app.approval.entity.WorkflowTemplate;
import com.app.approval.entity.WorkflowTemplateStep;
import com.app.approval.entity.enums.ApproverType;
import com.app.approval.entity.enums.RoleType;
import com.app.approval.entity.enums.WorkflowStatus;
import com.app.approval.exception.BadRequestException;
import com.app.approval.exception.ForbiddenException;
import com.app.approval.exception.ResourceNotFoundException;
import com.app.approval.repository.DepartmentRepository;
import com.app.approval.repository.UserRepository;
import com.app.approval.repository.WorkflowTemplateRepository;
import com.app.approval.repository.WorkflowTemplateStepRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.criteria.Predicate;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class WorkflowService {

    private final WorkflowTemplateRepository templateRepository;
    private final WorkflowTemplateStepRepository stepRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final RequestService requestService;
    private final AuditLogService auditLogService;

    public WorkflowService(
        WorkflowTemplateRepository templateRepository,
        WorkflowTemplateStepRepository stepRepository,
        UserRepository userRepository,
        DepartmentRepository departmentRepository,
        RequestService requestService,
        AuditLogService auditLogService
    ) {
        this.templateRepository = templateRepository;
        this.stepRepository = stepRepository;
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.requestService = requestService;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<WorkflowTemplateResponse> listAll() {
        return templateRepository.findAll().stream()
            .sorted(Comparator.comparing(WorkflowTemplate::getUpdatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public Page<WorkflowTemplateResponse> search(Pageable pageable, String q, WorkflowStatus status, String department, String requestType) {
        Specification<WorkflowTemplate> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(root.get("name")), pattern),
                    cb.like(cb.lower(root.get("department")), pattern)
                ));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (department != null && !department.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("department")), department.trim().toLowerCase()));
            }
            if (requestType != null && !requestType.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("requestType")), requestType.trim().toLowerCase()));
            }
            query.orderBy(cb.desc(root.get("updatedAt")));
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return templateRepository.findAll(spec, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<WorkflowTemplateResponse> listPending() {
        return templateRepository.findByStatusOrderByUpdatedAtDesc(WorkflowStatus.PENDING_APPROVAL)
            .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<String> getDistinctRequestTypes() {
        return templateRepository.findDistinctRequestTypesByStatus(WorkflowStatus.APPROVED);
    }

    @Transactional(readOnly = true)
    public WorkflowTemplateResponse get(UUID id) {
        return toResponse(getTemplate(id));
    }

    @Transactional
    public WorkflowTemplateResponse create(WorkflowTemplateUpsertDTO dto, String actorEmail) {
        User actor = getUser(actorEmail);
        validateAmounts(dto.getMinAmount(), dto.getMaxAmount());
        validateOverlap(null, dto);
        WorkflowTemplate template = new WorkflowTemplate();
        template.setName(dto.getName().trim());
        template.setDescription(dto.getDescription() != null ? dto.getDescription().trim() : null);
        template.setDepartment(dto.getDepartment().trim());
        template.setRequestType(dto.getRequestType().trim());
        template.setMinAmount(dto.getMinAmount());
        template.setMaxAmount(dto.getMaxAmount());
        template.setStatus(WorkflowStatus.DRAFT);
        template.setCreatedBy(actor);
        WorkflowTemplate saved = templateRepository.save(template);
        upsertSteps(saved, dto.getSteps() != null ? dto.getSteps() : List.of());
        if (actor.isAdmin()) {
            ensureUniqueApprovedPerDepartmentAndRequestType(saved.getDepartment(), saved.getRequestType());
            saved.setStatus(WorkflowStatus.APPROVED);
            saved.setApprovedBy(actor);
            saved.setApprovedAt(LocalDateTime.now());
            templateRepository.save(saved);
        }
        if (actorEmail != null) auditLogService.logWorkflowCreate(actorEmail, saved.getId().toString(), saved.getName());
        return toResponse(saved);
    }

    @Transactional
    public WorkflowTemplateResponse update(UUID id, WorkflowTemplateUpsertDTO dto, String actorEmail) {
        WorkflowTemplate template = getTemplate(id);
        if (template.getStatus() == WorkflowStatus.APPROVED) {
            throw new BadRequestException("Cannot edit an approved workflow. Deactivate it first.");
        }
        validateAmounts(dto.getMinAmount(), dto.getMaxAmount());
        validateOverlap(id, dto);
        template.setName(dto.getName().trim());
        template.setDescription(dto.getDescription() != null ? dto.getDescription().trim() : null);
        template.setDepartment(dto.getDepartment().trim());
        template.setRequestType(dto.getRequestType().trim());
        template.setMinAmount(dto.getMinAmount());
        template.setMaxAmount(dto.getMaxAmount());
        templateRepository.save(template);
        replaceSteps(template, dto.getSteps() != null ? dto.getSteps() : List.of());
        if (actorEmail != null) auditLogService.logWorkflowUpdate(actorEmail, id.toString(), "name=" + template.getName());
        return toResponse(template);
    }

    @Transactional
    public WorkflowTemplateResponse submitForApproval(UUID id, String actorEmail) {
        WorkflowTemplate template = getTemplate(id);
        if (template.getStatus() == WorkflowStatus.APPROVED) {
            throw new BadRequestException("Workflow is already approved");
        }
        template.setStatus(WorkflowStatus.PENDING_APPROVAL);
        templateRepository.save(template);
        return toResponse(template);
    }

    @Transactional
    public WorkflowTemplateResponse approve(UUID id, boolean approved, String actorEmail) {
        WorkflowTemplate template = getTemplate(id);
        User actor = getUser(actorEmail);
        if (!actor.isAdmin()) {
            throw new ForbiddenException("Only ADMIN can approve workflow templates");
        }
        if (template.getStatus() != WorkflowStatus.PENDING_APPROVAL) {
            throw new BadRequestException("Only PENDING_APPROVAL workflows can be approved/rejected");
        }
        if (approved) {
            ensureUniqueApprovedPerDepartmentAndRequestType(template.getDepartment(), template.getRequestType());
        }
        template.setStatus(approved ? WorkflowStatus.APPROVED : WorkflowStatus.REJECTED);
        template.setApprovedBy(actor);
        template.setApprovedAt(LocalDateTime.now());
        templateRepository.save(template);
        return toResponse(template);
    }

    /**
     * Ngưng áp dụng workflow: chuyển sang INACTIVE.
     * - Request đã tạo (đã gán steps) không đổi, vẫn duyệt bình thường.
     * - Request mới / chỉnh sửa (re-apply) chỉ match workflow APPROVED → workflow này không còn được dùng.
     * - Dropdown loại yêu cầu (request-types) chỉ lấy APPROVED → loại chỉ còn workflow này có thể biến khỏi dropdown.
     */
    @Transactional
    public void deactivate(UUID id, String actorEmail) {
        WorkflowTemplate template = getTemplate(id);
        String name = template.getName();
        template.setStatus(WorkflowStatus.INACTIVE);
        templateRepository.save(template);
        requestService.reassignRequestsFromDeactivatedWorkflow(id);
        if (actorEmail != null) auditLogService.logWorkflowDeactivate(actorEmail, id.toString(), name);
    }

    @Transactional
    public void activate(UUID id, String actorEmail) {
        WorkflowTemplate template = getTemplate(id);
        String name = template.getName();
        ensureUniqueApprovedPerDepartmentAndRequestTypeExcluding(template.getDepartment(), template.getRequestType(), template.getId());
        template.setStatus(WorkflowStatus.APPROVED);
        templateRepository.save(template);
        if (actorEmail != null) auditLogService.logWorkflowActivate(actorEmail, id.toString(), name);
    }

    @Transactional
    public void delete(UUID id, String actorEmail) {
        WorkflowTemplate template = getTemplate(id);
        String name = template.getName();
        if (template.getStatus() == WorkflowStatus.APPROVED) {
            throw new BadRequestException("Cannot delete an approved workflow. Deactivate it first.");
        }
        stepRepository.findByTemplateOrderByStepOrderAsc(template).forEach(stepRepository::delete);
        templateRepository.delete(template);
        if (actorEmail != null) auditLogService.logWorkflowDelete(actorEmail, id.toString(), name);
    }

    @Transactional(readOnly = true)
    public Optional<WorkflowTemplate> findApprovedTemplate(String department, String requestType) {
        if (department == null || department.isBlank() || requestType == null || requestType.isBlank()) return Optional.empty();
        return templateRepository
            .findFirstByDepartmentIgnoreCaseAndRequestTypeIgnoreCaseAndStatusOrderByUpdatedAtDesc(
                department.trim(), requestType.trim(), WorkflowStatus.APPROVED);
    }

    /** Danh sách workflow APPROVED theo (department, requestType). Dùng cho OTHER (nhiều loại other). */
    @Transactional(readOnly = true)
    public List<WorkflowTemplate> findApprovedTemplatesByDepartmentAndRequestType(String department, String requestType) {
        if (department == null || department.isBlank() || requestType == null || requestType.isBlank()) return List.of();
        return templateRepository.findByDepartmentIgnoreCaseAndRequestTypeIgnoreCaseAndStatusOrderByNameAsc(
            department.trim(), requestType.trim(), WorkflowStatus.APPROVED);
    }

    @Transactional(readOnly = true)
    public List<WorkflowTemplateStep> getSteps(WorkflowTemplate template) {
        return stepRepository.findByTemplateOrderByStepOrderAsc(template);
    }

    // ── Private helpers ──────────────────────────────────────────────

    private void validateAmounts(java.math.BigDecimal minAmount, java.math.BigDecimal maxAmount) {
        if (minAmount != null && minAmount.compareTo(java.math.BigDecimal.ZERO) < 0) {
            throw new BadRequestException("minAmount must be >= 0");
        }
        if (maxAmount != null && maxAmount.compareTo(java.math.BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("maxAmount must be > 0");
        }
        if (minAmount != null && maxAmount != null && maxAmount.compareTo(minAmount) < 0) {
            throw new BadRequestException("maxAmount must be greater than or equal to minAmount");
        }
    }

    /**
     * Ép rule: mỗi (department, requestType) chỉ có tối đa 1 workflow APPROVED.
     * Khi create request, backend map bằng (requestType + department) và luôn chọn đúng 1 template.
     */
    /** Mỗi (department, requestType) tối đa 1 APPROVED — ngoại lệ: requestType=OTHER cho phép nhiều workflow (nhiều "loại other" khác nhau). */
    private void ensureUniqueApprovedPerDepartmentAndRequestType(String department, String requestType) {
        if (department == null || department.isBlank() || requestType == null || requestType.isBlank()) return;
        if ("OTHER".equalsIgnoreCase(requestType.trim())) return;
        long count = templateRepository.countByDepartmentIgnoreCaseAndRequestTypeIgnoreCaseAndStatus(
            department.trim(), requestType.trim(), WorkflowStatus.APPROVED);
        if (count > 0) {
            throw new BadRequestException(
                "Already exists an APPROVED workflow for department=\"" + department + "\" and requestType=\"" + requestType + "\". "
                    + "Deactivate the other workflow first, or use a different department/requestType.");
        }
    }

    private void ensureUniqueApprovedPerDepartmentAndRequestTypeExcluding(String department, String requestType, UUID excludeId) {
        if (department == null || department.isBlank() || requestType == null || requestType.isBlank()) return;
        if ("OTHER".equalsIgnoreCase(requestType.trim())) return;
        long count = templateRepository.countByDepartmentIgnoreCaseAndRequestTypeIgnoreCaseAndStatusAndIdNot(
            department.trim(), requestType.trim(), WorkflowStatus.APPROVED, excludeId);
        if (count > 0) {
            throw new BadRequestException(
                "Already exists an APPROVED workflow for department=\"" + department + "\" and requestType=\"" + requestType + "\". "
                    + "Deactivate the other workflow first.");
        }
    }

    private void validateOverlap(UUID currentId, WorkflowTemplateUpsertDTO dto) {
        String dept = dto.getDepartment() != null ? dto.getDepartment().trim() : null;
        String type = dto.getRequestType() != null ? dto.getRequestType().trim() : null;
        if (dept == null || dept.isBlank() || type == null || type.isBlank()) {
            return;
        }
        List<WorkflowTemplate> overlaps = templateRepository.findOverlappingTemplates(
            dept,
            type,
            dto.getMinAmount(),
            dto.getMaxAmount()
        );
        if (currentId != null) {
            overlaps = overlaps.stream()
                .filter(t -> !t.getId().equals(currentId))
                .toList();
        }
        if (!overlaps.isEmpty()) {
            WorkflowTemplate t = overlaps.get(0);
            String existingMin = t.getMinAmount() != null ? t.getMinAmount().toPlainString() : "null";
            String existingMax = t.getMaxAmount() != null ? t.getMaxAmount().toPlainString() : "null";
            String newMin = dto.getMinAmount() != null ? dto.getMinAmount().toPlainString() : "null";
            String newMax = dto.getMaxAmount() != null ? dto.getMaxAmount().toPlainString() : "null";
            throw new BadRequestException(
                "Overlapping workflow for department=" + dept
                    + ", requestType=" + type
                    + ". Existing range [" + existingMin + ", " + existingMax + ")"
                    + " conflicts with new range [" + newMin + ", " + newMax + ")."
            );
        }
    }

    private WorkflowTemplate getTemplate(UUID id) {
        return templateRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Workflow not found"));
    }

    private User getUser(String email) {
        if (email == null || email.isBlank()) throw new ForbiddenException("Authentication required");
        return userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    /**
     * Validate step DTO theo approverType:
     * - USER  → approverValue phải là email hợp lệ, tồn tại, active, có role approve
     * - ROLE  → approverValue phải là tên RoleType hợp lệ (APPROVER hoặc ADMIN)
     * - MANAGER / DEPARTMENT_HEAD → không cần approverValue
     */
    private void validateStep(WorkflowTemplateStepDTO s) {
        ApproverType type = s.getApproverType();
        String value = s.getApproverValue() != null ? s.getApproverValue().trim() : "";

        if (type == ApproverType.USER) {
            // If departmentId is set, USER type can be auto-routed (approverValue may be empty).
            if (value.isEmpty() && s.getDepartmentId() == null) {
                throw new BadRequestException("approverValue (email) is required for USER type");
            }
            if (value.isEmpty()) return;
            User u = userRepository.findByEmail(value)
                .orElseThrow(() -> new BadRequestException("Approver not found: " + value));
            if (!u.canApprove()) throw new BadRequestException("User cannot approve: " + value);
            if (!Boolean.TRUE.equals(u.getActive())) throw new BadRequestException("Approver is inactive: " + value);
        } else if (type == ApproverType.ROLE) {
            if (value.isEmpty()) throw new BadRequestException("approverValue (role name) is required for ROLE type");
            try {
                RoleType role = RoleType.valueOf(value.toUpperCase());
                if (role == RoleType.REQUESTER) throw new BadRequestException("REQUESTER cannot be an approver role");
            } catch (IllegalArgumentException e) {
                throw new BadRequestException("Invalid role value: " + value + ". Use APPROVER or ADMIN.");
            }
        }
        // MANAGER and DEPARTMENT_HEAD: no value required
    }

    private void replaceSteps(WorkflowTemplate template, List<WorkflowTemplateStepDTO> steps) {
        stepRepository.findByTemplateOrderByStepOrderAsc(template).forEach(stepRepository::delete);
        upsertSteps(template, steps);
    }

    private void upsertSteps(WorkflowTemplate template, List<WorkflowTemplateStepDTO> steps) {
        if (steps == null || steps.isEmpty()) return;
        Set<Integer> orders = new HashSet<>();
        for (WorkflowTemplateStepDTO s : steps) {
            if (s.getStepOrder() == null || s.getStepOrder() <= 0) {
                throw new BadRequestException("Step order must be >= 1");
            }
            if (!orders.add(s.getStepOrder())) {
                throw new BadRequestException("Duplicate step order: " + s.getStepOrder());
            }
            validateStep(s);
            WorkflowTemplateStep step = new WorkflowTemplateStep();
            step.setTemplate(template);
            step.setStepOrder(s.getStepOrder());
            step.setApproverType(s.getApproverType());
            Department dept = s.getDepartmentId() != null
                ? departmentRepository.findById(s.getDepartmentId()).orElse(null)
                : null;
            step.setDepartment(dept);
            String value = s.getApproverValue() != null ? s.getApproverValue().trim() : null;
            step.setApproverValue(value == null || value.isEmpty() ? null : value);
            step.setNote(s.getNote());
            stepRepository.save(step);
        }
    }

    private WorkflowTemplateResponse toResponse(WorkflowTemplate t) {
        List<WorkflowTemplateStepResponse> steps = stepRepository.findByTemplateOrderByStepOrderAsc(t)
            .stream()
            .map(s -> {
                WorkflowTemplateStepResponse r = new WorkflowTemplateStepResponse();
                r.setId(s.getId());
                r.setStepOrder(s.getStepOrder());
                ApproverType type = s.getApproverType() != null ? s.getApproverType() : ApproverType.USER;
                r.setApproverType(type);
                r.setDepartmentId(s.getDepartment() != null ? s.getDepartment().getId() : null);
                r.setApproverValue(s.getApproverValue());
                r.setApproverLabel(buildApproverLabel(type, s.getApproverValue()));
                r.setNote(s.getNote());
                return r;
            })
            .toList();

        WorkflowTemplateResponse res = new WorkflowTemplateResponse();
        res.setId(t.getId());
        res.setName(t.getName());
        res.setDescription(t.getDescription());
        res.setDepartment(t.getDepartment());
        res.setRequestType(t.getRequestType());
        res.setMinAmount(t.getMinAmount());
        res.setMaxAmount(t.getMaxAmount());
        res.setStatus(t.getStatus());
        res.setCreatedByEmail(t.getCreatedBy() != null ? t.getCreatedBy().getEmail() : null);
        res.setApprovedByEmail(t.getApprovedBy() != null ? t.getApprovedBy().getEmail() : null);
        res.setApprovedAt(t.getApprovedAt());
        res.setUpdatedAt(t.getUpdatedAt());
        res.setSteps(steps);
        return res;
    }

    /** Tạo label hiển thị cho approver theo type. */
    private String buildApproverLabel(ApproverType type, String value) {
        return switch (type) {
            case USER -> {
                if (value == null || value.isBlank()) yield "—";
                yield userRepository.findByEmail(value)
                    .map(u -> u.getFullName() != null ? u.getFullName() + " (" + value + ")" : value)
                    .orElse(value);
            }
            case ROLE -> "Role: " + (value != null ? value : "—");
            case MANAGER -> "Direct Manager";
            case DEPARTMENT_HEAD -> "Department Head";
        };
    }
}
