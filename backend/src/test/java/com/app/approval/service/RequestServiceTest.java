package com.app.approval.service;

import com.app.approval.dto.request.AssignApproverDTO;
import com.app.approval.dto.request.CreateRequestDTO;
import com.app.approval.dto.request.RejectRequestDTO;
import com.app.approval.dto.response.RequestResponse;
import com.app.approval.dto.response.RequestStatsResponse;
import com.app.approval.entity.ApprovalStep;
import com.app.approval.entity.Request;
import com.app.approval.entity.User;
import com.app.approval.entity.enums.RequestStatus;
import com.app.approval.entity.enums.RoleType;
import com.app.approval.entity.enums.StepStatus;
import com.app.approval.exception.BadRequestException;
import com.app.approval.exception.ForbiddenException;
import com.app.approval.repository.ApprovalActionRepository;
import com.app.approval.repository.ApprovalStepRepository;
import com.app.approval.repository.RequestRepository;
import com.app.approval.repository.UserRepository;
import com.app.approval.repository.WorkflowTemplateRepository;
import com.app.approval.repository.WorkflowTemplateStepRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.*;

/**
 * Unit tests cho RequestService.
 *
 * Pattern: Arrange → Act → Assert
 * - Arrange: chuẩn bị data, mock
 * - Act: gọi method cần test
 * - Assert: kiểm tra kết quả
 */
@ExtendWith(MockitoExtension.class)
class RequestServiceTest {

    // ── Mocks (giả lập các dependency) ──
    @Mock private RequestRepository requestRepository;
    @Mock private UserRepository userRepository;
    @Mock private ApprovalStepRepository stepRepository;   // Tên phải khớp với field trong RequestService
    @Mock private ApprovalActionRepository actionRepository;
    @Mock private AuditHashService auditHashService;
    @Mock private AuditLogService auditLogService;
    @Mock private WorkflowTemplateRepository workflowTemplateRepository;
    @Mock private WorkflowTemplateStepRepository workflowTemplateStepRepository;

    @InjectMocks
    private RequestService requestService;

    // ── Test data ──
    private User requester;

    @BeforeEach
    void setUp() {
        requester = new User();
        requester.setId(UUID.randomUUID());  // ID cần thiết để so sánh trong assignApprover
        requester.setEmail("requester@example.com");
        requester.setRole(RoleType.REQUESTER);
        requester.setActive(true);
        requester.setFullName("Nguyen Van A");
        requester.setDepartment(null); // optional: tests don't need department for create/submit/assign
    }

    // ══════════════════════════════════════════════════════════════
    // SCENARIO 1: getStats() - đếm số lượng request theo trạng thái
    // ══════════════════════════════════════════════════════════════

    @Test
    @DisplayName("getStats: trả về đúng số request theo từng trạng thái")
    void getStats_returnsCountsFromRepository() {
        // Arrange (service uses countByStatusAndDeletedAtIsNull)
        when(requestRepository.countByStatusAndDeletedAtIsNull(RequestStatus.PENDING)).thenReturn(5L);
        when(requestRepository.countByStatusAndDeletedAtIsNull(RequestStatus.APPROVED)).thenReturn(10L);
        when(requestRepository.countByStatusAndDeletedAtIsNull(RequestStatus.REJECTED)).thenReturn(2L);

        // Act
        RequestStatsResponse stats = requestService.getStats();

        // Assert
        assertNotNull(stats);
        assertEquals(5L, stats.getPending());
        assertEquals(10L, stats.getApproved());
        assertEquals(2L, stats.getRejected());
        verify(requestRepository, times(1)).countByStatusAndDeletedAtIsNull(RequestStatus.PENDING);
        verify(requestRepository, times(1)).countByStatusAndDeletedAtIsNull(RequestStatus.APPROVED);
        verify(requestRepository, times(1)).countByStatusAndDeletedAtIsNull(RequestStatus.REJECTED);
    }

    // ══════════════════════════════════════════════════════════════
    // SCENARIO 2: create() - tạo request mới phải ở trạng thái DRAFT
    // ══════════════════════════════════════════════════════════════

    @Test
    @DisplayName("create: request mới tạo phải có status = DRAFT")
    void create_newRequest_shouldBeDraft() {
        // Arrange
        CreateRequestDTO dto = new CreateRequestDTO();
        dto.setTitle("Test Request");
        dto.setRequestType("OTHER");

        when(userRepository.findByEmail("requester@example.com")).thenReturn(Optional.of(requester));
        when(workflowTemplateRepository
            .findFirstByDepartmentIgnoreCaseAndRequestTypeIgnoreCaseAndStatusOrderByUpdatedAtDesc(any(), any(), any()))
            .thenReturn(Optional.empty());

        Request savedRequest = new Request();
        savedRequest.setId(UUID.randomUUID());
        savedRequest.setTitle("Test Request");
        savedRequest.setStatus(RequestStatus.DRAFT);
        savedRequest.setRequestType("OTHER");
        savedRequest.setCreatedBy(requester);
        when(requestRepository.save(any())).thenReturn(savedRequest);

        // Act
        RequestResponse response = requestService.create(dto, "requester@example.com");

        // Assert
        assertNotNull(response);
        assertEquals(RequestStatus.DRAFT, response.getStatus());
    }

    // ══════════════════════════════════════════════════════════════
    // SCENARIO 3: submit() - chỉ creator mới được submit
    // ══════════════════════════════════════════════════════════════

    @Test
    @DisplayName("submit: người khác không thể submit request của người khác")
    void submit_byNonCreator_shouldThrowForbidden() {
        // Arrange
        UUID requestId = UUID.randomUUID();
        Request request = new Request();
        request.setId(requestId);
        request.setStatus(RequestStatus.DRAFT);
        request.setCreatedBy(requester);
        request.setRequestType("OTHER");

        User stranger = new User();
        stranger.setEmail("stranger@example.com");
        stranger.setRole(RoleType.REQUESTER);
        stranger.setActive(true);
        stranger.setFullName("Le Van C");

        when(requestRepository.findByIdAndDeletedAtIsNullWithCreator(requestId)).thenReturn(Optional.of(request));
        when(userRepository.findByEmail("stranger@example.com")).thenReturn(Optional.of(stranger));

        // Act + Assert
        assertThrows(ForbiddenException.class,
            () -> requestService.submit(requestId, "stranger@example.com"));
    }

    @Test
    @DisplayName("submit: không thể submit request đã PENDING")
    void submit_alreadyPending_shouldThrowBadRequest() {
        // Arrange
        UUID requestId = UUID.randomUUID();
        Request request = new Request();
        request.setId(requestId);
        request.setStatus(RequestStatus.PENDING); // đã PENDING rồi
        request.setCreatedBy(requester);
        request.setRequestType("OTHER");

        when(requestRepository.findByIdAndDeletedAtIsNullWithCreator(requestId)).thenReturn(Optional.of(request));
        when(userRepository.findByEmail("requester@example.com")).thenReturn(Optional.of(requester));

        // Act + Assert
        assertThrows(BadRequestException.class,
            () -> requestService.submit(requestId, "requester@example.com"));
    }

    // ══════════════════════════════════════════════════════════════
    // SCENARIO 4: assignApprover() - chỉ APPROVER/ADMIN được gán làm approver
    // ══════════════════════════════════════════════════════════════

    @Test
    @DisplayName("assignApprover: REQUESTER không thể được gán làm approver")
    void assignApprover_withRequesterRole_shouldThrowBadRequest() {
        // Arrange
        UUID requestId = UUID.randomUUID();
        Request request = new Request();
        request.setId(requestId);
        request.setStatus(RequestStatus.DRAFT);
        request.setCreatedBy(requester);
        request.setRequestType("OTHER");

        User requesterAsApprover = new User();
        requesterAsApprover.setEmail("anotherRequester@example.com");
        requesterAsApprover.setRole(RoleType.REQUESTER); // Không có quyền duyệt
        requesterAsApprover.setActive(true);
        requesterAsApprover.setFullName("Requester X");

        AssignApproverDTO dto = new AssignApproverDTO();
        dto.setApproverEmail("anotherRequester@example.com");
        dto.setStepOrder(1);

        when(requestRepository.findByIdAndDeletedAtIsNullWithCreator(requestId)).thenReturn(Optional.of(request));
        when(userRepository.findByEmail("requester@example.com")).thenReturn(Optional.of(requester));
        when(userRepository.findByEmail("anotherRequester@example.com")).thenReturn(Optional.of(requesterAsApprover));
        when(stepRepository.findByRequest(request)).thenReturn(List.of());

        // Act + Assert
        assertThrows(BadRequestException.class,
            () -> requestService.assignApprover(requestId, dto, "requester@example.com"));
    }

    @Test
    @DisplayName("assignApprover: creator không thể là approver của chính request của mình")
    void assignApprover_creatorCannotApproveOwnRequest_shouldThrowBadRequest() {
        // Arrange
        UUID requestId = UUID.randomUUID();
        Request request = new Request();
        request.setId(requestId);
        request.setStatus(RequestStatus.DRAFT);
        request.setCreatedBy(requester);
        request.setRequestType("OTHER");

        // requester được nâng quyền APPROVER
        User requesterWithApproverRole = new User();
        requesterWithApproverRole.setId(requester.getId());
        requesterWithApproverRole.setEmail("requester@example.com");
        requesterWithApproverRole.setRole(RoleType.APPROVER);
        requesterWithApproverRole.setActive(true);
        requesterWithApproverRole.setFullName("Nguyen Van A");

        AssignApproverDTO dto = new AssignApproverDTO();
        dto.setApproverEmail("requester@example.com");  // Chính mình làm approver
        dto.setStepOrder(1);

        when(requestRepository.findByIdAndDeletedAtIsNullWithCreator(requestId)).thenReturn(Optional.of(request));
        when(userRepository.findByEmail("requester@example.com"))
            .thenReturn(Optional.of(requesterWithApproverRole));
        when(stepRepository.findByRequest(request)).thenReturn(List.of());

        // Act + Assert
        assertThrows(BadRequestException.class,
            () -> requestService.assignApprover(requestId, dto, "requester@example.com"));
    }

    // ══════════════════════════════════════════════════════════════
    // SCENARIO 5: delete() - chỉ xóa được DRAFT hoặc PENDING
    // ══════════════════════════════════════════════════════════════

    @Test
    @DisplayName("delete: không thể xóa request đã APPROVED")
    void delete_approvedRequest_shouldThrowBadRequest() {
        // Arrange
        UUID requestId = UUID.randomUUID();
        Request request = new Request();
        request.setId(requestId);
        request.setStatus(RequestStatus.APPROVED); // Đã duyệt rồi
        request.setCreatedBy(requester);
        request.setRequestType("OTHER");

        when(requestRepository.findByIdAndDeletedAtIsNullWithCreator(requestId)).thenReturn(Optional.of(request));

        // Act + Assert
        assertThrows(BadRequestException.class,
            () -> requestService.delete(requestId, "requester@example.com"));
    }

    @Test
    @DisplayName("delete: người khác không thể xóa request của người khác")
    void delete_byNonOwner_shouldThrowForbidden() {
        // Arrange
        UUID requestId = UUID.randomUUID();
        Request request = new Request();
        request.setId(requestId);
        request.setStatus(RequestStatus.DRAFT);
        request.setCreatedBy(requester);
        request.setRequestType("OTHER");

        when(requestRepository.findByIdAndDeletedAtIsNullWithCreator(requestId)).thenReturn(Optional.of(request));

        // Act + Assert
        assertThrows(ForbiddenException.class,
            () -> requestService.delete(requestId, "hacker@example.com"));
    }

    // ══════════════════════════════════════════════════════════════
    // SCENARIO 6: approveRequest() - approver duyệt step PENDING
    // ══════════════════════════════════════════════════════════════

    @Test
    @DisplayName("approveRequest: approver duyệt step PENDING thành công")
    void approveRequest_pendingStep_shouldApproveAndUpdateRequestWhenAllApproved() {
        UUID requestId = UUID.randomUUID();
        Request request = new Request();
        request.setId(requestId);
        request.setStatus(RequestStatus.PENDING);
        request.setCreatedBy(requester);
        request.setRequestType("OTHER");

        User approver = new User();
        approver.setId(UUID.randomUUID());
        approver.setEmail("approver@example.com");
        approver.setRole(RoleType.APPROVER);
        approver.setActive(true);
        approver.setFullName("Approver B");

        ApprovalStep step = new ApprovalStep();
        step.setId(UUID.randomUUID());
        step.setRequest(request);
        step.setApprover(approver);
        step.setStepOrder(1);
        step.setStatus(StepStatus.PENDING);

        when(requestRepository.findByIdAndDeletedAtIsNullWithCreator(requestId)).thenReturn(Optional.of(request));
        when(userRepository.findByEmail("approver@example.com")).thenReturn(Optional.of(approver));
        when(stepRepository.findByRequestAndApproverAndStatus(request, approver, StepStatus.PENDING))
            .thenReturn(Optional.of(step));
        when(stepRepository.findByRequestOrderByStepOrderAsc(request)).thenReturn(List.of(step));
        when(stepRepository.save(any())).thenReturn(step);
        when(requestRepository.save(any())).thenReturn(request);
        when(actionRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        RequestResponse response = requestService.approveRequest(requestId, "approver@example.com");

        assertNotNull(response);
        verify(stepRepository).save(step);
        verify(requestRepository).save(request);
        assertEquals(RequestStatus.APPROVED, request.getStatus());
    }

    // ══════════════════════════════════════════════════════════════
    // SCENARIO 7: rejectRequest() - approver từ chối
    // ══════════════════════════════════════════════════════════════

    @Test
    @DisplayName("rejectRequest: approver từ chối → request REJECTED")
    void rejectRequest_pendingStep_shouldRejectRequest() {
        UUID requestId = UUID.randomUUID();
        Request request = new Request();
        request.setId(requestId);
        request.setStatus(RequestStatus.PENDING);
        request.setCreatedBy(requester);
        request.setRequestType("OTHER");

        User approver = new User();
        approver.setId(UUID.randomUUID());
        approver.setEmail("approver@example.com");
        approver.setRole(RoleType.APPROVER);
        approver.setActive(true);
        approver.setFullName("Approver B");

        ApprovalStep step = new ApprovalStep();
        step.setId(UUID.randomUUID());
        step.setRequest(request);
        step.setApprover(approver);
        step.setStepOrder(1);
        step.setStatus(StepStatus.PENDING);

        RejectRequestDTO dto = new RejectRequestDTO();
        dto.setReason("Not enough information");

        when(requestRepository.findByIdAndDeletedAtIsNullWithCreator(requestId)).thenReturn(Optional.of(request));
        when(userRepository.findByEmail("approver@example.com")).thenReturn(Optional.of(approver));
        when(stepRepository.findByRequestAndApproverAndStatus(request, approver, StepStatus.PENDING))
            .thenReturn(Optional.of(step));
        when(stepRepository.save(any())).thenReturn(step);
        when(requestRepository.save(any())).thenReturn(request);
        when(actionRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        RequestResponse response = requestService.rejectRequest(requestId, dto, "approver@example.com");

        assertNotNull(response);
        assertEquals(RequestStatus.REJECTED, request.getStatus());
        verify(requestRepository).save(request);
    }
}
