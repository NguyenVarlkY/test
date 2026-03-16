package com.app.approval.service;

import com.app.approval.dto.response.AuditLogResponse;
import com.app.approval.entity.AuditLog;
import com.app.approval.repository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Service
public class AuditLogService {

    private static final Logger log = LoggerFactory.getLogger(AuditLogService.class);

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Async
    @Transactional
    public void logRoleChange(String actorEmail, String targetUserId, String targetEmail, String oldRole, String newRole) {
        AuditLog entry = buildBaseEntry("ROLE_CHANGE", "USER", targetUserId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(String.format("role %s -> %s (user: %s)", oldRole, newRole, targetEmail));
        auditLogRepository.save(entry);
        log.debug("Audit: ROLE_CHANGE by {} for user {}", actorEmail, targetEmail);
    }

    @Async
    @Transactional
    public void logApprovalAction(String actorEmail, String action, String requestId, String stepId, String comment,
                                   String requestTitle, Integer stepOrder, String approverEmail) {
        AuditLog entry = buildBaseEntry(action, "STEP", stepId);
        entry.setActorEmail(actorEmail);
        StringBuilder details = new StringBuilder("requestId=").append(requestId);
        if (requestTitle != null && !requestTitle.isBlank()) details.append(", title=").append(requestTitle);
        if (stepOrder != null) details.append(", stepOrder=").append(stepOrder);
        if (approverEmail != null && !approverEmail.isBlank()) details.append(", approver=").append(approverEmail);
        if (comment != null && !comment.isBlank()) details.append(", comment=").append(comment);
        entry.setDetails(details.toString());
        auditLogRepository.save(entry);
        log.debug("Audit: {} by {} for step {} requestId={}", action, actorEmail, stepId, requestId);
    }

    @Async
    @Transactional
    public void logRequestCreate(String actorEmail, String requestId, String title, String requestType) {
        AuditLog entry = buildBaseEntry("REQUEST_CREATE", "REQUEST", requestId);
        entry.setActorEmail(actorEmail);
        String details = "title=" + (title != null ? title : "");
        if (requestType != null && !requestType.isBlank()) details += ", requestType=" + requestType;
        entry.setDetails(details);
        auditLogRepository.save(entry);
        log.debug("Audit: REQUEST_CREATE by {} requestId={} title={}", actorEmail, requestId, title);
    }

    @Async
    @Transactional
    public void logRequestView(String actorEmail, String requestId, String title) {
        AuditLog entry = buildBaseEntry("REQUEST_VIEW", "REQUEST", requestId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(title != null && !title.isBlank() ? "title=" + title : "viewed request");
        auditLogRepository.save(entry);
        log.debug("Audit: REQUEST_VIEW by {} for request {} title={}", actorEmail, requestId, title);
    }

    @Async
    @Transactional
    public void logRequestUpdate(String actorEmail, String requestId, String details) {
        AuditLog entry = buildBaseEntry("REQUEST_UPDATE", "REQUEST", requestId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(details != null && !details.isBlank() ? details : "updated");
        auditLogRepository.save(entry);
        log.debug("Audit: REQUEST_UPDATE by {} for request {}", actorEmail, requestId);
    }

    @Async
    @Transactional
    public void logRequestSubmit(String actorEmail, String requestId, String title) {
        AuditLog entry = buildBaseEntry("REQUEST_SUBMIT", "REQUEST", requestId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(title != null && !title.isBlank()
            ? "title=" + title + ", status: DRAFT -> PENDING"
            : "status: DRAFT -> PENDING");
        auditLogRepository.save(entry);
        log.debug("Audit: REQUEST_SUBMIT by {} requestId={} title={}", actorEmail, requestId, title);
    }

    @Async
    @Transactional
    public void logRequestWithdraw(String actorEmail, String requestId, String title) {
        AuditLog entry = buildBaseEntry("REQUEST_WITHDRAW", "REQUEST", requestId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(title != null && !title.isBlank() ? "title=" + title + ", withdrawn/deleted" : "withdrawn");
        auditLogRepository.save(entry);
        log.debug("Audit: REQUEST_WITHDRAW by {} requestId={}", actorEmail, requestId);
    }

    @Async
    @Transactional
    public void logRequestAddStep(String actorEmail, String requestId, String requestTitle, String approverEmail, int stepOrder, String note) {
        AuditLog entry = buildBaseEntry("REQUEST_ADD_STEP", "REQUEST", requestId);
        entry.setActorEmail(actorEmail);
        StringBuilder sb = new StringBuilder();
        if (requestTitle != null && !requestTitle.isBlank()) sb.append("title=").append(requestTitle).append(", ");
        sb.append("approver=").append(approverEmail != null ? approverEmail : "").append(", stepOrder=").append(stepOrder);
        if (note != null && !note.isBlank()) sb.append(", note=").append(note);
        entry.setDetails(sb.toString());
        auditLogRepository.save(entry);
        log.debug("Audit: REQUEST_ADD_STEP by {} requestId={} approver={} stepOrder={}", actorEmail, requestId, approverEmail, stepOrder);
    }

    @Async
    @Transactional
    public void logRequestAddAttachment(String actorEmail, String requestId, String attachmentType, String nameOrDetail) {
        AuditLog entry = buildBaseEntry("REQUEST_ADD_ATTACHMENT", "REQUEST", requestId);
        entry.setActorEmail(actorEmail);
        String details = "type=" + (attachmentType != null ? attachmentType : "unknown");
        if (nameOrDetail != null && !nameOrDetail.isBlank()) details += ", name=" + nameOrDetail;
        entry.setDetails(details);
        auditLogRepository.save(entry);
        log.debug("Audit: REQUEST_ADD_ATTACHMENT by {} requestId={} type={} name={}", actorEmail, requestId, attachmentType, nameOrDetail);
    }

    @Async
    @Transactional
    public void logRequestDeleteAttachment(String actorEmail, String requestId, String attachmentName) {
        AuditLog entry = buildBaseEntry("REQUEST_DELETE_ATTACHMENT", "REQUEST", requestId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(attachmentName != null && !attachmentName.isBlank() ? "name=" + attachmentName : "attachment deleted");
        auditLogRepository.save(entry);
        log.debug("Audit: REQUEST_DELETE_ATTACHMENT by {} requestId={} name={}", actorEmail, requestId, attachmentName);
    }

    @Async
    @Transactional
    public void logPasswordChange(String actorEmail) {
        AuditLog entry = buildBaseEntry("PASSWORD_CHANGE", "USER", actorEmail);
        entry.setActorEmail(actorEmail);
        entry.setDetails("password changed");
        auditLogRepository.save(entry);
        log.debug("Audit: PASSWORD_CHANGE by {}", actorEmail);
    }

    @Async
    @Transactional
    public void logDocCreate(String actorEmail, String docId, String title) {
        AuditLog entry = buildBaseEntry("DOC_CREATE", "DOC", docId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(title != null ? "title=" + title : "created");
        auditLogRepository.save(entry);
        log.debug("Audit: DOC_CREATE by {} docId={}", actorEmail, docId);
    }

    @Async
    @Transactional
    public void logDocUpdate(String actorEmail, String docId, String details) {
        AuditLog entry = buildBaseEntry("DOC_UPDATE", "DOC", docId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(details != null ? details : "updated");
        auditLogRepository.save(entry);
        log.debug("Audit: DOC_UPDATE by {} docId={}", actorEmail, docId);
    }

    @Async
    @Transactional
    public void logDocDelete(String actorEmail, String docId, String title) {
        AuditLog entry = buildBaseEntry("DOC_DELETE", "DOC", docId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(title != null ? "title=" + title : "deleted");
        auditLogRepository.save(entry);
        log.debug("Audit: DOC_DELETE by {} docId={}", actorEmail, docId);
    }

    @Async
    @Transactional
    public void logDocSetActive(String actorEmail, String docId, String title, boolean active) {
        String action = active ? "DOC_ACTIVATE" : "DOC_DEACTIVATE";
        AuditLog entry = buildBaseEntry(action, "DOC", docId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(title != null ? "title=" + title + " active=" + active : "active=" + active);
        auditLogRepository.save(entry);
        log.debug("Audit: {} by {} docId={}", action, actorEmail, docId);
    }

    @Async
    @Transactional
    public void logUserCreate(String actorEmail, String targetUserId, String targetEmail) {
        AuditLog entry = buildBaseEntry("USER_CREATE", "USER", targetUserId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(targetEmail != null ? "email=" + targetEmail : "created");
        auditLogRepository.save(entry);
        log.debug("Audit: USER_CREATE by {} target={}", actorEmail, targetEmail);
    }

    @Async
    @Transactional
    public void logUserUpdate(String actorEmail, String targetUserId, String targetEmail) {
        AuditLog entry = buildBaseEntry("USER_UPDATE", "USER", targetUserId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(targetEmail != null ? "email=" + targetEmail : "updated");
        auditLogRepository.save(entry);
        log.debug("Audit: USER_UPDATE by {} target={}", actorEmail, targetEmail);
    }

    @Async
    @Transactional
    public void logUserToggleActive(String actorEmail, String targetUserId, String targetEmail, boolean active) {
        AuditLog entry = buildBaseEntry(active ? "USER_ACTIVATE" : "USER_DEACTIVATE", "USER", targetUserId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(targetEmail != null ? "email=" + targetEmail + " active=" + active : "active=" + active);
        auditLogRepository.save(entry);
        log.debug("Audit: USER_ACTIVATE/DEACTIVATE by {} target={} active={}", actorEmail, targetEmail, active);
    }

    @Async
    @Transactional
    public void logUserSoftDelete(String actorEmail, String targetUserId, String targetEmail) {
        AuditLog entry = buildBaseEntry("USER_DEACTIVATE", "USER", targetUserId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(targetEmail != null ? "email=" + targetEmail + " (soft delete)" : "soft delete");
        auditLogRepository.save(entry);
        log.debug("Audit: USER_DEACTIVATE (soft delete) by {} target={}", actorEmail, targetEmail);
    }

    @Async
    @Transactional
    public void logWorkflowCreate(String actorEmail, String workflowId, String name) {
        AuditLog entry = buildBaseEntry("WORKFLOW_CREATE", "WORKFLOW", workflowId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(name != null ? "name=" + name : "created");
        auditLogRepository.save(entry);
        log.debug("Audit: WORKFLOW_CREATE by {} workflowId={}", actorEmail, workflowId);
    }

    @Async
    @Transactional
    public void logWorkflowUpdate(String actorEmail, String workflowId, String details) {
        AuditLog entry = buildBaseEntry("WORKFLOW_UPDATE", "WORKFLOW", workflowId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(details != null ? details : "updated");
        auditLogRepository.save(entry);
        log.debug("Audit: WORKFLOW_UPDATE by {} workflowId={}", actorEmail, workflowId);
    }

    @Async
    @Transactional
    public void logWorkflowDelete(String actorEmail, String workflowId, String name) {
        AuditLog entry = buildBaseEntry("WORKFLOW_DELETE", "WORKFLOW", workflowId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(name != null ? "name=" + name : "deleted");
        auditLogRepository.save(entry);
        log.debug("Audit: WORKFLOW_DELETE by {} workflowId={}", actorEmail, workflowId);
    }

    @Async
    @Transactional
    public void logWorkflowActivate(String actorEmail, String workflowId, String name) {
        AuditLog entry = buildBaseEntry("WORKFLOW_ACTIVATE", "WORKFLOW", workflowId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(name != null ? "name=" + name : "activated");
        auditLogRepository.save(entry);
        log.debug("Audit: WORKFLOW_ACTIVATE by {} workflowId={}", actorEmail, workflowId);
    }

    @Async
    @Transactional
    public void logWorkflowDeactivate(String actorEmail, String workflowId, String name) {
        AuditLog entry = buildBaseEntry("WORKFLOW_DEACTIVATE", "WORKFLOW", workflowId);
        entry.setActorEmail(actorEmail);
        entry.setDetails(name != null ? "name=" + name : "deactivated");
        auditLogRepository.save(entry);
        log.debug("Audit: WORKFLOW_DEACTIVATE by {} workflowId={}", actorEmail, workflowId);
    }

    @Transactional(readOnly = true)
    public Page<AuditLogResponse> getAuditLogsPage(Pageable pageable, String targetType) {
        int size = Math.min(Math.max(pageable.getPageSize(), 1), 100);
        var sort = pageable.getSort().isSorted() ? pageable.getSort() : Sort.by(Sort.Direction.DESC, "createdAt");
        var p = PageRequest.of(pageable.getPageNumber(), size, sort);
        if (targetType != null && !targetType.isBlank()) {
            return auditLogRepository.findByTargetTypeOrderByCreatedAtDesc(targetType.trim(), p).map(this::toResponse);
        }
        return auditLogRepository.findByOrderByCreatedAtDesc(p).map(this::toResponse);
    }

    /** Delegation audit logs for the current user only (actor = current user). For use on delegation page by any authenticated user. */
    @Transactional(readOnly = true)
    public Page<AuditLogResponse> getDelegationAuditLogsForCurrentUser(Pageable pageable) {
        String actorEmail = null;
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getName() != null && !auth.getName().isBlank()) {
            actorEmail = auth.getName();
        }
        if (actorEmail == null) {
            return Page.empty(pageable);
        }
        int size = Math.min(Math.max(pageable.getPageSize(), 1), 100);
        var sort = pageable.getSort().isSorted() ? pageable.getSort() : Sort.by(Sort.Direction.DESC, "createdAt");
        var p = PageRequest.of(pageable.getPageNumber(), size, sort);
        return auditLogRepository.findByTargetTypeAndActorEmailOrderByCreatedAtDesc("DELEGATION", actorEmail, p).map(this::toResponse);
    }

    @Async
    @Transactional
    public void logDelegationCreate(String actorEmail, String delegationId, String delegateEmail) {
        AuditLog entry = buildBaseEntry("DELEGATION_CREATE", "DELEGATION", delegationId);
        entry.setActorEmail(actorEmail);
        entry.setDetails("delegate=" + (delegateEmail != null ? delegateEmail : ""));
        auditLogRepository.save(entry);
    }

    @Async
    @Transactional
    public void logDelegationUpdate(String actorEmail, String delegationId) {
        AuditLog entry = buildBaseEntry("DELEGATION_UPDATE", "DELEGATION", delegationId);
        entry.setActorEmail(actorEmail);
        auditLogRepository.save(entry);
    }

    @Async
    @Transactional
    public void logDelegationDelete(String actorEmail, String delegationId, String delegateEmail) {
        AuditLog entry = buildBaseEntry("DELEGATION_DELETE", "DELEGATION", delegationId);
        entry.setActorEmail(actorEmail);
        entry.setDetails("delegate=" + (delegateEmail != null ? delegateEmail : ""));
        auditLogRepository.save(entry);
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> getAuditLogsForRequest(String requestId, int limit) {
        var pageRequest = PageRequest.of(0, limit);
        var page = auditLogRepository
            .findByTargetTypeAndTargetIdOrderByCreatedAtDesc("REQUEST", requestId, pageRequest);
        return page.getContent()
            .stream()
            .map(this::toResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public Page<AuditLogResponse> getAuditLogsForRequestPage(String requestId, int page, int size) {
        int pageIndex = Math.max(page, 0);
        int pageSize = Math.min(Math.max(size, 1), 200);
        var pageRequest = PageRequest.of(pageIndex, pageSize);
        var logsPage = auditLogRepository
            .findByTargetTypeAndTargetIdOrderByCreatedAtDesc("REQUEST", requestId, pageRequest);
        return logsPage.map(this::toResponse);
    }

    private AuditLogResponse toResponse(AuditLog a) {
        AuditLogResponse res = new AuditLogResponse();
        res.setId(a.getId());
        res.setActionType(a.getActionType());
        res.setActorEmail(a.getActorEmail());
        res.setTargetType(a.getTargetType());
        res.setTargetId(a.getTargetId());
        res.setDetails(a.getDetails());
        res.setIpAddress(a.getIpAddress());
        res.setUserAgent(a.getUserAgent());
        res.setCreatedAt(a.getCreatedAt());
        return res;
    }

    private AuditLog buildBaseEntry(String actionType, String targetType, String targetId) {
        AuditLog entry = new AuditLog();
        entry.setActionType(actionType);
        entry.setTargetType(targetType);
        entry.setTargetId(targetId);

        try {
            HttpServletRequest request = resolveCurrentRequest();
            if (request != null) {
                entry.setIpAddress(resolveClientIp(request));
                entry.setUserAgent(request.getHeader("User-Agent"));
            }

            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated()) {
                String email = auth.getName();
                if (email != null && !email.isBlank() && !"anonymousUser".equalsIgnoreCase(email)) {
                    entry.setActorEmail(email);
                }
            }
        } catch (Exception e) {
            log.warn("Failed to enrich audit log with context: {}", e.getMessage());
        }

        return entry;
    }

    private HttpServletRequest resolveCurrentRequest() {
        RequestAttributes attrs = RequestContextHolder.getRequestAttributes();
        if (attrs instanceof ServletRequestAttributes servletAttributes) {
            return servletAttributes.getRequest();
        }
        return null;
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp;
        }
        return request.getRemoteAddr();
    }
}
