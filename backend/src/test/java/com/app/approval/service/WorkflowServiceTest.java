package com.app.approval.service;

import com.app.approval.dto.request.WorkflowTemplateStepDTO;
import com.app.approval.dto.request.WorkflowTemplateUpsertDTO;
import com.app.approval.entity.User;
import com.app.approval.entity.WorkflowTemplate;
import com.app.approval.entity.enums.RoleType;
import com.app.approval.entity.enums.WorkflowStatus;
import com.app.approval.exception.ForbiddenException;
import com.app.approval.repository.UserRepository;
import com.app.approval.repository.WorkflowTemplateRepository;
import com.app.approval.repository.WorkflowTemplateStepRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/**
 * Test cho WorkflowService.
 * Mục tiêu: dễ đọc, dễ bảo trì — dùng helper tạo dữ liệu test, tên test mô tả rõ hành vi.
 */
@ExtendWith(MockitoExtension.class)
class WorkflowServiceTest {

    private static final String ADMIN_EMAIL = "admin@example.com";
    private static final String REQUESTER_EMAIL = "requester1@example.com";
    private static final String DEPARTMENT_SALES = "Sales";
    private static final String REQUEST_TYPE_PR = "PR";

    @Mock
    WorkflowTemplateRepository templateRepository;
    @Mock
    WorkflowTemplateStepRepository stepRepository;
    @Mock
    UserRepository userRepository;

    @InjectMocks
    WorkflowService workflowService;

    // --- Helper: tạo user giả cho test ---
    private static User createMockUser(String email, RoleType role, String fullName) {
        User u = new User();
        u.setEmail(email);
        u.setRole(role);
        u.setActive(true);
        u.setFullName(fullName);
        return u;
    }

    // --- Helper: tạo workflow template giả (trạng thái chờ duyệt) ---
    private static WorkflowTemplate createMockWorkflow(UUID id, User createdBy, String department, String requestType) {
        WorkflowTemplate t = new WorkflowTemplate();
        t.setId(id);
        t.setStatus(WorkflowStatus.PENDING_APPROVAL);
        t.setCreatedBy(createdBy);
        t.setDepartment(department);
        t.setRequestType(requestType);
        t.setName("WF");
        return t;
    }

    /**
     * Khi người tạo workflow tự duyệt workflow của mình → hệ thống từ chối (Forbidden).
     */
    @Test
    void approve_shouldBlockCreatorApprovingOwnWorkflow() {
        UUID workflowId = UUID.randomUUID();
        User creator = createMockUser(ADMIN_EMAIL, RoleType.ADMIN, "Admin");
        WorkflowTemplate workflow = createMockWorkflow(workflowId, creator, DEPARTMENT_SALES, REQUEST_TYPE_PR);

        when(templateRepository.findById(workflowId)).thenReturn(Optional.of(workflow));
        when(userRepository.findByEmail(ADMIN_EMAIL)).thenReturn(Optional.of(creator));

        assertThrows(ForbiddenException.class,
                () -> workflowService.approve(workflowId, true, ADMIN_EMAIL));
    }

    /**
     * Khi tạo workflow mà bước duyệt gán cho user không phải APPROVER/ADMIN → ném lỗi.
     */
    @Test
    void create_shouldRejectWhenApproverIsNotAllowedRole() {
        User admin = createMockUser(ADMIN_EMAIL, RoleType.ADMIN, "Admin");
        User requester = createMockUser(REQUESTER_EMAIL, RoleType.REQUESTER, "Req");

        when(userRepository.findByEmail(ADMIN_EMAIL)).thenReturn(Optional.of(admin));
        when(userRepository.findByEmail(REQUESTER_EMAIL)).thenReturn(Optional.of(requester));
        when(templateRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        WorkflowTemplateUpsertDTO dto = new WorkflowTemplateUpsertDTO();
        dto.setName("WF");
        dto.setDepartment(DEPARTMENT_SALES);
        dto.setRequestType(REQUEST_TYPE_PR);
        WorkflowTemplateStepDTO step = new WorkflowTemplateStepDTO();
        step.setStepOrder(1);
        step.setApproverType(com.app.approval.entity.enums.ApproverType.USER);
        step.setApproverValue(REQUESTER_EMAIL);
        dto.setSteps(List.of(step));

        assertThrows(RuntimeException.class,
                () -> workflowService.create(dto, ADMIN_EMAIL));
    }
}

