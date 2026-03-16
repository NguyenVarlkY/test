package com.app.approval.service;

import com.app.approval.entity.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestTemplate;

@Service
public class NotificationDeliveryService {

    private static final Logger log = LoggerFactory.getLogger(NotificationDeliveryService.class);

    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${app.slack.webhook-url:}")
    private String slackWebhookUrl;

    @Value("${app.mail.from:noreply@approval.local}")
    private String mailFrom;

    @Async
    public void sendEmailAsync(User to, String subject, String body) {
        // Email sending disabled (no JavaMailSender on classpath in this setup)
        log.debug("Skipping email to {} with subject '{}'", to != null ? to.getEmail() : "null", subject);
    }

    @Async
    public void sendSlackAsync(String message) {
        if (slackWebhookUrl == null || slackWebhookUrl.isBlank()) return;
        try {
            String payload = "{\"text\":\"" + escapeJson(message) + "\"}";
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            restTemplate.postForObject(slackWebhookUrl, new HttpEntity<>(payload, headers), String.class);
            log.debug("Slack notification sent");
        } catch (Exception e) {
            log.warn("Failed to send Slack notification: {}", e.getMessage());
        }
    }

    private static String escapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\")
            .replace("\"", "\\\"")
            .replace("\n", "\\n");
    }
}
