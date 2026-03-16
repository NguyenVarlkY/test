package com.app.approval.service;

import com.app.approval.dto.request.ReportBugDTO;
import com.app.approval.entity.User;
import com.app.approval.entity.enums.RoleType;
import com.app.approval.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class ReportBugService {

    private static final Logger log = LoggerFactory.getLogger(ReportBugService.class);

    private final UserRepository userRepository;
    private final JavaMailSender mailSender;

    public ReportBugService(
            UserRepository userRepository,
            @Autowired(required = false) JavaMailSender mailSender) {
        this.userRepository = userRepository;
        this.mailSender = mailSender;
    }

    @Value("${app.report.admin-email:}")
    private String adminEmailOverride;

    /**
     * Sends bug report email to admins.
     * Cách 1: Ưu tiên gửi tới email của user có role ADMIN và active trong DB.
     * Nếu không có admin nào trong DB, mới dùng app.report.admin-email (nếu cấu hình).
     *
     * @return true if email was sent, false if not (no recipients or send failed).
     */
    public boolean sendReport(String reporterEmail, ReportBugDTO dto) {
        try {
            if (dto == null) {
                log.warn("Bug report DTO is null");
                return false;
            }
            String title = dto.getTitle() != null ? dto.getTitle() : "(no title)";
            List<User> admins = userRepository.findByRoleAndActive(RoleType.ADMIN, true);
            List<String> adminEmails = admins.stream()
                .map(User::getEmail)
                .filter(e -> e != null && !e.isBlank())
                .collect(Collectors.toList());
            String[] to = adminEmails.isEmpty() && adminEmailOverride != null && !adminEmailOverride.isBlank()
                ? new String[]{adminEmailOverride.trim()}
                : adminEmails.toArray(new String[0]);
            if (to.length == 0) {
                logReport(reporterEmail, dto, title, "no admin email");
                return false;
            }

            if (mailSender == null) {
                logReport(reporterEmail, dto, title, "mail not configured");
                return false;
            }

            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(to);
            msg.setSubject("[Bug Report] " + title);
            String body = String.format(
                "Báo lỗi từ ứng dụng (Report Bug)\n" +
                "================================\n\n" +
                "Người báo: %s\n\n" +
                "Tiêu đề: %s\n\n" +
                "Mô tả:\n%s\n\n" +
                "Các bước tái hiện:\n%s\n\n" +
                "Trình duyệt / Thiết bị: %s\n\n" +
                "--------------------------------\n" +
                "Gửi lúc: %s",
                reporterEmail,
                title,
                dto.getDescription() != null && !dto.getDescription().isBlank() ? dto.getDescription() : "(không có)",
                dto.getSteps() != null && !dto.getSteps().isBlank() ? dto.getSteps() : "(không có)",
                dto.getBrowser() != null && !dto.getBrowser().isBlank() ? dto.getBrowser() : "(không có)",
                java.time.LocalDateTime.now().toString()
            );
            msg.setText(body);
            mailSender.send(msg);
            log.info("Bug report sent to admins from {}", reporterEmail);
            return true;
        } catch (Throwable e) {
            log.error("Bug report handling failed: {}", e.getMessage());
            if (dto != null) {
                logReport(reporterEmail, dto, dto.getTitle() != null ? dto.getTitle() : "(no title)", "send failed");
            }
            return false;
        }
    }

    /** Ghi report vào log để admin xem khi chưa cấu hình mail hoặc gửi thất bại. */
    private void logReport(String reporterEmail, ReportBugDTO dto, String title, String reason) {
        String body = String.format(
            "Người báo: %s | Tiêu đề: %s | Mô tả: %s | Bước tái hiện: %s | Trình duyệt: %s | (Lý do: %s)",
            reporterEmail,
            title,
            dto.getDescription() != null && !dto.getDescription().isBlank() ? dto.getDescription() : "(không có)",
            dto.getSteps() != null && !dto.getSteps().isBlank() ? dto.getSteps() : "(không có)",
            dto.getBrowser() != null && !dto.getBrowser().isBlank() ? dto.getBrowser() : "(không có)",
            reason
        );
        log.info("[BUG REPORT - xem log khi chưa cấu hình mail] {}", body);
    }
}
