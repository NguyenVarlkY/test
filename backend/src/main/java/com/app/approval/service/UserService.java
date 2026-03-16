package com.app.approval.service;

import com.app.approval.dto.request.ChangePasswordDTO;
import com.app.approval.dto.request.CreateUserDTO;
import com.app.approval.dto.request.UpdateProfileDTO;
import com.app.approval.dto.request.UpdateUserAdminDTO;
import com.app.approval.dto.response.UserResponse;
import com.app.approval.dto.response.UserSuggestionResponse;
import com.app.approval.entity.Department;
import com.app.approval.entity.JobTitle;
import com.app.approval.entity.User;
import com.app.approval.entity.enums.RoleType;
import com.app.approval.exception.BadRequestException;
import com.app.approval.exception.ResourceNotFoundException;
import com.app.approval.repository.DepartmentRepository;
import com.app.approval.repository.JobTitleRepository;
import com.app.approval.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

/**
 * UserService - xử lý business logic liên quan đến người dùng.
 *
 * Clean Code:
 *  - Dùng custom exceptions thay RuntimeException
 *  - Tách helper method findUserById để tái sử dụng
 *  - @Transactional(readOnly=true) mặc định; ghi đè @Transactional cho write methods
 */
@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final JobTitleRepository jobTitleRepository;
    private final AuditLogService auditLogService;
    private final PasswordEncoder passwordEncoder;

    public UserService(
        UserRepository userRepository,
        DepartmentRepository departmentRepository,
        JobTitleRepository jobTitleRepository,
        AuditLogService auditLogService,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.jobTitleRepository = jobTitleRepository;
        this.auditLogService = auditLogService;
        this.passwordEncoder = passwordEncoder;
    }

    public Page<UserResponse> getAllUsers(Pageable pageable) {
        return userRepository.findAll(pageable).map(this::toResponse);
    }

    /** Lấy chi tiết 1 user theo id (cho ADMIN dùng). */
    public UserResponse getById(UUID id) {
        return toResponse(findUserById(id));
    }

    /** Tìm kiếm user theo email/fullName, lọc theo role và active. Admin luôn xếp đầu danh sách (role ASC). */
    public Page<UserResponse> searchUsers(String q, RoleType role, Boolean active, Pageable pageable) {
        Specification<User> spec = buildSearchSpec(q, role, active);
        Sort sort = Sort.by(Sort.Direction.ASC, "role").and(pageable.getSort());
        Pageable sorted = PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
        return userRepository.findAll(spec, sorted).map(this::toResponse);
    }

    public UserResponse getCurrent(String email) {
        return toResponse(findUserByEmail(email));
    }

    @Transactional
    public UserResponse updateCurrent(String email, UpdateProfileDTO dto) {
        User user = findUserByEmail(email);
        validateDateOfBirth(dto.getDateOfBirth());

        user.setFullName(dto.getFullName());
        if (dto.getAvatarUrl() != null && !dto.getAvatarUrl().isBlank()) {
            user.setAvatarUrl(dto.getAvatarUrl().trim());
        }
        user.setPhone(dto.getPhone());
        if (user.getRole() == RoleType.ADMIN) {
            user.setDepartment(resolveDepartment(dto.getDepartmentId()));
            user.setJobTitle(resolveJobTitle(dto.getJobTitleId()));
        }
        user.setDateOfBirth(dto.getDateOfBirth());
        user.setGender(dto.getGender());
        user.setLanguage(dto.getLanguage());
        user.setAddress(dto.getAddress());
        user.setCountry(dto.getCountry());

        String newEmail = dto.getEmail();
        if (newEmail != null && !newEmail.isBlank()
                && !newEmail.equalsIgnoreCase(user.getEmail())) {
            if (userRepository.existsByEmail(newEmail)) {
                throw new BadRequestException("Email is already in use");
            }
            user.setEmail(newEmail);
        }

        userRepository.save(user);
        return toResponse(user);
    }

    @Transactional
    public void changePassword(String email, ChangePasswordDTO dto) {
        User user = findUserByEmail(email);
        if (!passwordEncoder.matches(dto.getCurrentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(dto.getNewPassword()));
        userRepository.save(user);
        auditLogService.logPasswordChange(email);
    }

    /** Admin đặt lại mật khẩu cho user bất kỳ. */
    @Transactional
    public void adminResetPassword(UUID userId, String rawPassword, String actorEmail) {
        if (rawPassword == null || rawPassword.isBlank()) {
            throw new BadRequestException("Password is required");
        }
        if (rawPassword.length() < 6) {
            throw new BadRequestException("Password must be at least 6 characters");
        }
        User user = findUserById(userId);
        user.setPasswordHash(passwordEncoder.encode(rawPassword.trim()));
        userRepository.save(user);
        auditLogService.logPasswordChange(actorEmail != null ? actorEmail : "ADMIN_RESET:" + user.getEmail());
    }

    /** Tìm approver/admin để suggest khi gán bước duyệt. */
    public List<UserSuggestionResponse> searchApprovers(String search, UUID departmentId) {
        List<User> users;
        if (departmentId != null) {
            List<User> admins = userRepository.findByRoleAndActive(RoleType.ADMIN, true);
            List<User> approversInDept = userRepository.findByRoleInAndActiveAndDepartment_Id(
                List.of(RoleType.APPROVER), true, departmentId);
            users = new java.util.ArrayList<>(admins);
            for (User u : approversInDept) {
                if (users.stream().noneMatch(a -> a.getId().equals(u.getId()))) users.add(u);
            }
            List<User> superAdmins = userRepository.findActiveSuperAdmins(RoleType.ADMIN);
            for (User u : superAdmins) {
                if (users.stream().noneMatch(a -> a.getId().equals(u.getId()))) users.add(u);
            }
        } else {
            List<RoleType> roles = List.of(RoleType.APPROVER, RoleType.ADMIN);
            users = (search != null && !search.isBlank())
                ? userRepository.findByRoleInAndActiveAndFullNameContainingIgnoreCase(roles, true, search)
                : userRepository.findByRoleInAndActive(roles, true);
        }
        if (search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase();
            users = users.stream()
                .filter(u -> (u.getFullName() != null && u.getFullName().toLowerCase().contains(q))
                    || (u.getEmail() != null && u.getEmail().toLowerCase().contains(q)))
                .toList();
        }
        return users.stream().map(this::toSuggestion).toList();
    }

    /** Gợi ý người được ủy quyền: chỉ REQUESTER cùng phòng ban; admin không truyền departmentId = rỗng (bắt buộc cùng phòng). */
    public List<UserSuggestionResponse> searchDelegationDelegates(UUID departmentId, String search) {
        List<User> users;
        if (departmentId == null) {
            return List.of();
        }
        users = userRepository.findByRoleInAndActiveAndDepartment_Id(List.of(RoleType.REQUESTER), true, departmentId);
        if (search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase();
            users = users.stream()
                .filter(u -> (u.getFullName() != null && u.getFullName().toLowerCase().contains(q))
                    || (u.getEmail() != null && u.getEmail().toLowerCase().contains(q)))
                .toList();
        }
        return users.stream().map(this::toSuggestion).toList();
    }

    /**
     * Admin thay đổi role user.
     * Nhận trực tiếp RoleType (ADMIN / APPROVER / REQUESTER).
     */
    @Transactional
    public UserResponse changeRole(UUID userId, RoleType newRoleType, String actorEmail) {
        User user = findUserById(userId);
        if (newRoleType == null) {
            throw new BadRequestException("Role is required");
        }
        if (actorEmail != null && actorEmail.equalsIgnoreCase(user.getEmail())) {
            throw new BadRequestException("You cannot change your own role");
        }
        if (newRoleType == RoleType.ADMIN) {
            throw new BadRequestException("Cannot assign ADMIN role through this action");
        }
        String oldRoleCode = user.getRole().name();
        user.setRole(newRoleType);
        userRepository.save(user);
        auditLogService.logRoleChange(actorEmail, userId.toString(), user.getEmail(), oldRoleCode, newRoleType.name());
        return toResponse(user);
    }

    @Transactional
    public UserResponse toggleActive(UUID id) {
        User user = findUserById(id);
        user.setActive(!Boolean.TRUE.equals(user.getActive()));
        User saved = userRepository.save(user);
        String actor = SecurityContextHolder.getContext().getAuthentication() != null
            ? SecurityContextHolder.getContext().getAuthentication().getName() : null;
        if (actor != null && !"anonymousUser".equals(actor)) {
            auditLogService.logUserToggleActive(actor, id.toString(), saved.getEmail(), Boolean.TRUE.equals(saved.getActive()));
        }
        return toResponse(saved);
    }

    /** Admin tạo user: có thể nhập password, nếu bỏ trống thì sinh ngẫu nhiên. */
    @Transactional
    public UserResponse createUser(CreateUserDTO dto) {
        if (userRepository.existsByEmail(dto.getEmail())) {
            throw new BadRequestException("Email is already in use");
        }
        User user = new User();
        user.setEmail(dto.getEmail().trim());
        user.setFullName(dto.getFullName().trim());
        String rawPassword = (dto.getPassword() != null && !dto.getPassword().isBlank())
            ? dto.getPassword().trim()
            : generateRandomPassword();
        if (rawPassword.length() < 6) {
            throw new BadRequestException("Password must be at least 6 characters");
        }
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(dto.getRole());
        user.setDepartment(resolveDepartment(dto.getDepartmentId()));
        user.setJobTitle(resolveJobTitle(dto.getJobTitleId()));
        user.setActive(true);
        User saved = userRepository.save(user);
        String actor = SecurityContextHolder.getContext().getAuthentication() != null
            ? SecurityContextHolder.getContext().getAuthentication().getName() : null;
        if (actor != null && !"anonymousUser".equals(actor)) {
            auditLogService.logUserCreate(actor, saved.getId().toString(), saved.getEmail());
        }
        return toResponse(saved);
    }

    /** Admin cập nhật thông tin user. Không thể đặt role ADMIN qua method này. Chỉ admin tổng mới set được superAdmin. */
    @Transactional
    public UserResponse updateUserAdmin(UUID id, UpdateUserAdminDTO dto, String currentUserEmail) {
        User user = findUserById(id);
        if (dto.getSuperAdmin() != null) {
            User actor = findUserByEmail(currentUserEmail);
            if (!actor.isSuperAdmin()) {
                throw new com.app.approval.exception.ForbiddenException("Only super admin can set super admin flag");
            }
            user.setSuperAdmin(dto.getSuperAdmin());
        }
        validateDateOfBirth(dto.getDateOfBirth());
        if (dto.getFullName() != null) user.setFullName(dto.getFullName().trim());
        if (dto.getAvatarUrl() != null) user.setAvatarUrl(dto.getAvatarUrl().trim().isEmpty() ? null : dto.getAvatarUrl().trim());
        if (dto.getPhone() != null) user.setPhone(dto.getPhone().trim().isEmpty() ? null : dto.getPhone().trim());
        // Department and jobTitle: always update to allow clearing (frontend sends null when "_none" selected)
        user.setDepartment(resolveDepartment(dto.getDepartmentId()));
        if (dto.getDateOfBirth() != null) user.setDateOfBirth(dto.getDateOfBirth());
        if (dto.getGender() != null) user.setGender(dto.getGender().trim().isEmpty() ? null : dto.getGender().trim());
        if (dto.getLanguage() != null) user.setLanguage(dto.getLanguage().trim().isEmpty() ? null : dto.getLanguage().trim());
        user.setJobTitle(resolveJobTitle(dto.getJobTitleId()));
        if (dto.getAddress() != null) user.setAddress(dto.getAddress().trim().isEmpty() ? null : dto.getAddress().trim());
        if (dto.getCountry() != null) user.setCountry(dto.getCountry().trim().isEmpty() ? null : dto.getCountry().trim());
        if (dto.getActive() != null) user.setActive(dto.getActive());
        if (dto.getRole() != null && dto.getRole() != RoleType.ADMIN) user.setRole(dto.getRole());
        String newEmail = dto.getEmail();
        if (newEmail != null && !newEmail.isBlank() && !newEmail.equalsIgnoreCase(user.getEmail())) {
            if (userRepository.existsByEmail(newEmail)) {
                throw new BadRequestException("Email is already in use");
            }
            user.setEmail(newEmail.trim());
        }
        User saved = userRepository.save(user);
        if (currentUserEmail != null) {
            auditLogService.logUserUpdate(currentUserEmail, id.toString(), saved.getEmail());
        }
        return toResponse(saved);
    }

    /** Admin xóa mềm user (set active = false). Không cho xóa chính mình. */
    @Transactional
    public void deleteUser(UUID id) {
        User user = findUserById(id);
        String actorEmail = null;
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getPrincipal() != null) {
            actorEmail = auth.getName();
        }
        if (actorEmail != null && !actorEmail.isBlank() && user.getEmail() != null
            && user.getEmail().equalsIgnoreCase(actorEmail)) {
            throw new BadRequestException("You cannot delete (deactivate) your own account");
        }
        String email = user.getEmail();
        user.setActive(false);
        userRepository.save(user);
        if (actorEmail != null && !"anonymousUser".equals(actorEmail)) {
            auditLogService.logUserSoftDelete(actorEmail, id.toString(), email);
        }
    }

    // ── Mappers ────────────────────────────────────────────────────

    public UserResponse toResponse(User u) {
        UserResponse res = new UserResponse();
        res.setId(u.getId());
        res.setEmail(u.getEmail());
        res.setFullName(u.getFullName());
        res.setRole(u.getRole());
        res.setRoleName(prettyRoleName(u.getRole()));
        res.setActive(Boolean.TRUE.equals(u.getActive()));
        res.setCreatedAt(u.getCreatedAt());
        res.setAvatarUrl(u.getAvatarUrl());
        res.setPhone(u.getPhone());
        if (u.getDepartment() != null) {
            res.setDepartmentId(u.getDepartment().getId());
            res.setDepartmentName(u.getDepartment().getName());
        }
        res.setDateOfBirth(u.getDateOfBirth());
        res.setGender(u.getGender());
        res.setLanguage(u.getLanguage());
        if (u.getJobTitle() != null) {
            res.setJobTitleId(u.getJobTitle().getId());
            res.setJobTitleName(u.getJobTitle().getName());
        }
        res.setAddress(u.getAddress());
        res.setCountry(u.getCountry());
        res.setSuperAdmin(u.getSuperAdmin());
        return res;
    }

    private UserSuggestionResponse toSuggestion(User u) {
        UserSuggestionResponse res = new UserSuggestionResponse();
        res.setId(u.getId());
        res.setFullName(u.getFullName());
        res.setEmail(u.getEmail());
        res.setRole(u.getRole());
        res.setSuperAdmin(Boolean.TRUE.equals(u.getSuperAdmin()));
        return res;
    }

    // ── Private helpers ────────────────────────────────────────────

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found: " + email));
    }

    private User findUserById(UUID id) {
        return userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
    }

    private void validateDateOfBirth(LocalDate dateOfBirth) {
        if (dateOfBirth == null) return;
        LocalDate today = LocalDate.now();
        if (dateOfBirth.isAfter(today)) {
            throw new BadRequestException("Date of birth cannot be in the future");
        }
        if (dateOfBirth.isAfter(today.minusYears(18))) {
            throw new BadRequestException("Must be at least 18 years old");
        }
    }

    private Specification<User> buildSearchSpec(String q, RoleType role, Boolean active) {
        return (root, query, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(root.get("email")), pattern),
                    cb.like(cb.lower(root.get("fullName")), pattern)
                ));
            }
            if (role != null) predicates.add(cb.equal(root.get("role"), role));
            if (active != null) predicates.add(cb.equal(root.get("active"), active));
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
    }

    private String prettyRoleName(RoleType role) {
        if (role == null) return "";
        return switch (role) {
            case ADMIN -> "Administrator";
            case APPROVER -> "Approver";
            case REQUESTER -> "Requester";
        };
    }

    private Department resolveDepartment(UUID departmentId) {
        if (departmentId == null) return null;
        return departmentRepository.findById(departmentId).orElse(null);
    }

    private JobTitle resolveJobTitle(UUID jobTitleId) {
        if (jobTitleId == null) return null;
        return jobTitleRepository.findById(jobTitleId).orElse(null);
    }

    private static String generateRandomPassword() {
        SecureRandom random = new SecureRandom();
        byte[] bytes = new byte[24];
        random.nextBytes(bytes);
        String encoded = Base64.getEncoder().encodeToString(bytes).replaceAll("[^a-zA-Z0-9]", "");
        return encoded.isEmpty()
            ? UUID.randomUUID().toString().replace("-", "")
            : encoded.substring(0, Math.min(20, encoded.length()));
    }
}
