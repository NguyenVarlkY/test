package com.app.approval.service;

import com.app.approval.dto.request.CreateDelegationDTO;
import com.app.approval.dto.request.UpdateDelegationDTO;
import com.app.approval.dto.response.DelegationResponse;
import com.app.approval.entity.ApprovalDelegation;
import com.app.approval.entity.User;
import com.app.approval.entity.enums.RoleType;
import com.app.approval.exception.BadRequestException;
import com.app.approval.exception.ForbiddenException;
import com.app.approval.exception.ResourceNotFoundException;
import com.app.approval.repository.ApprovalDelegationRepository;
import com.app.approval.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class DelegationService {

    private final ApprovalDelegationRepository delegationRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public DelegationService(ApprovalDelegationRepository delegationRepository, UserRepository userRepository,
                             AuditLogService auditLogService) {
        this.delegationRepository = delegationRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public DelegationResponse create(String delegatorEmail, CreateDelegationDTO dto) {
        User delegator = userRepository.findByEmail(delegatorEmail)
            .orElseThrow(() -> new ResourceNotFoundException("Delegator not found"));
        User delegate = userRepository.findByEmail(dto.getDelegateEmail())
            .orElseThrow(() -> new ResourceNotFoundException("Delegate not found"));

        if (delegator.getId().equals(delegate.getId())) {
            throw new BadRequestException("Delegator and delegate must be different");
        }
        if (!dto.getEndAt().isAfter(dto.getStartAt())) {
            throw new BadRequestException("End time must be after start time");
        }
        LocalDateTime now = LocalDateTime.now();
        if (dto.getStartAt().isBefore(now)) {
            throw new BadRequestException("Start date/time cannot be in the past");
        }
        if (dto.getEndAt().isBefore(now)) {
            throw new BadRequestException("End date/time cannot be in the past");
        }
        // Chỉ được ủy quyền trong cùng phòng ban; hoặc delegator là ADMIN (được ủy quyền cho mọi người); hoặc delegate là ADMIN.
        if (delegator.getRole() != RoleType.ADMIN && delegate.getRole() != RoleType.ADMIN) {
            var dDept = delegator.getDepartment();
            var gDept = delegate.getDepartment();
            boolean sameDepartment = (dDept == null && gDept == null)
                || (dDept != null && gDept != null && dDept.getId().equals(gDept.getId()));
            if (!sameDepartment) {
                throw new BadRequestException("Delegation is only allowed within the same department");
            }
        }

        ApprovalDelegation delegation = new ApprovalDelegation();
        delegation.setDelegator(delegator);
        delegation.setDelegate(delegate);
        delegation.setStartAt(dto.getStartAt());
        delegation.setEndAt(dto.getEndAt());
        ApprovalDelegation saved = delegationRepository.save(delegation);
        auditLogService.logDelegationCreate(delegatorEmail, saved.getId().toString(), delegate.getEmail());
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ApprovalDelegation> findActiveDelegationsForDelegate(User delegate, LocalDateTime now) {
        return delegationRepository
            .findByDelegateAndStartAtLessThanEqualAndEndAtGreaterThanEqual(delegate, now, now);
    }

    @Transactional(readOnly = true)
    public List<DelegationResponse> listByDelegator(String email) {
        User delegator = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return delegationRepository.findByDelegatorOrderByStartAtDesc(delegator)
            .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<DelegationResponse> listByDelegate(String email) {
        User delegate = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return delegationRepository.findByDelegateOrderByStartAtDesc(delegate)
            .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public DelegationResponse getById(UUID id, String email) {
        ApprovalDelegation d = delegationRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Delegation not found"));
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!d.getDelegator().getId().equals(user.getId()) && !d.getDelegate().getId().equals(user.getId())) {
            throw new ForbiddenException("You can only view your own delegations");
        }
        return toResponse(d);
    }

    @Transactional
    public DelegationResponse update(UUID id, UpdateDelegationDTO dto, String email) {
        ApprovalDelegation d = delegationRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Delegation not found"));
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!d.getDelegator().getId().equals(user.getId())) {
            throw new ForbiddenException("Only the delegator can update this delegation");
        }
        if (!dto.getEndAt().isAfter(dto.getStartAt())) {
            throw new BadRequestException("End time must be after start time");
        }
        LocalDateTime now = LocalDateTime.now();
        if (dto.getStartAt().isBefore(now)) {
            throw new BadRequestException("Start date/time cannot be in the past");
        }
        if (dto.getEndAt().isBefore(now)) {
            throw new BadRequestException("End date/time cannot be in the past");
        }
        d.setStartAt(dto.getStartAt());
        d.setEndAt(dto.getEndAt());
        DelegationResponse res = toResponse(delegationRepository.save(d));
        auditLogService.logDelegationUpdate(email, id.toString());
        return res;
    }

    @Transactional
    public void delete(UUID id, String email) {
        ApprovalDelegation d = delegationRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Delegation not found"));
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!d.getDelegator().getId().equals(user.getId())) {
            throw new ForbiddenException("Only the delegator can delete this delegation");
        }
        String delegateEmail = d.getDelegate() != null ? d.getDelegate().getEmail() : null;
        delegationRepository.delete(d);
        auditLogService.logDelegationDelete(email, id.toString(), delegateEmail);
    }

    private DelegationResponse toResponse(ApprovalDelegation d) {
        DelegationResponse res = new DelegationResponse();
        res.setId(d.getId());
        if (d.getDelegator() != null) {
            res.setDelegatorEmail(d.getDelegator().getEmail());
            res.setDelegatorName(d.getDelegator().getFullName());
        }
        if (d.getDelegate() != null) {
            res.setDelegateEmail(d.getDelegate().getEmail());
            res.setDelegateName(d.getDelegate().getFullName());
        }
        res.setStartAt(d.getStartAt());
        res.setEndAt(d.getEndAt());
        res.setCreatedAt(d.getCreatedAt());
        return res;
    }
}

