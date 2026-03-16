package com.app.approval.service;

import com.app.approval.entity.ApprovalStep;
import com.app.approval.entity.User;
import com.app.approval.entity.enums.RoleType;
import com.app.approval.entity.enums.StepStatus;
import com.app.approval.repository.ApprovalStepRepository;
import com.app.approval.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Dịch vụ escalation: tự động từ chối request quá hạn và nhắc admin khi bước duyệt chờ quá lâu.
 * Chạy theo cron (mặc định 9h sáng hàng ngày).
 */
@Service
public class EscalationService {

    /** Số ngày chờ mà sau đó coi là "quá lâu" và gửi thông báo cho admin */
    private static final int ESCALATION_DAYS = 3;

    private static final Logger log = LoggerFactory.getLogger(EscalationService.class);

    private final ApprovalStepRepository stepRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final RequestService requestService;

    public EscalationService(
            ApprovalStepRepository stepRepository,
            UserRepository userRepository,
            NotificationService notificationService,
            RequestService requestService
    ) {
        this.stepRepository = stepRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.requestService = requestService;
    }

    /**
     * Bước 1: Tự động từ chối request đã quá hạn.
     * Bước 2: Tìm các bước duyệt đang PENDING và tạo từ hơn ESCALATION_DAYS ngày.
     * Bước 3: Với mỗi bước đó, gửi thông báo cho tất cả admin.
     */
    @Scheduled(cron = "${app.escalation.cron:0 0 9 * * ?}")
    @Transactional
    public void checkExpiredApprovals() {
        autoRejectOverdueRequests();
        notifyAdminsOfLongPendingSteps();
    }

    /** Từ chối các request đã quá deadline; ghi log số request bị từ chối. */
    private void autoRejectOverdueRequests() {
        int rejected = requestService.autoRejectOverdueRequests();
        if (rejected > 0) {
            log.info("Auto-rejected {} request(s) past deadline", rejected);
        }
    }

    /** Tìm bước duyệt chờ lâu, tạo nội dung thông báo và gửi cho từng admin. */
    private void notifyAdminsOfLongPendingSteps() {
        LocalDateTime cutoff = LocalDateTime.now().minusDays(ESCALATION_DAYS);
        List<ApprovalStep> pendingSteps = stepRepository.findByStatusAndCreatedAtBefore(StepStatus.PENDING, cutoff);
        if (pendingSteps.isEmpty()) {
            return;
        }

        List<User> admins = userRepository.findByRoleAndActive(RoleType.ADMIN, true);
        for (ApprovalStep step : pendingSteps) {
            String message = buildEscalationMessage(step);
            sendEscalationToAdmins(admins, step, message);
            log.info("Escalation notified for step {} request {}", step.getId(), step.getRequest().getId());
        }
    }

    /** Tạo nội dung thông báo cho một bước duyệt chờ quá lâu. */
    private String buildEscalationMessage(ApprovalStep step) {
        return String.format(
                "Escalation: Request \"%s\" (step %d) has been pending for more than %d days. Approver: %s",
                step.getRequest().getTitle(),
                step.getStepOrder(),
                ESCALATION_DAYS,
                step.getApprover().getEmail()
        );
    }

    /** Gửi thông báo escalation tới tất cả admin. */
    private void sendEscalationToAdmins(List<User> admins, ApprovalStep step, String message) {
        String requestId = step.getRequest().getId().toString();
        for (User admin : admins) {
            notificationService.createForUser(admin, message, "REQUEST", requestId);
        }
    }
}

