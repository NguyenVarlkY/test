package com.app;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Entry point của ứng dụng Approval (quản lý yêu cầu & quy trình duyệt).
 * EnableAsync: gửi mail / thông báo bất đồng bộ.
 * EnableScheduling: chạy job định kỳ (ví dụ escalation).
 */
@SpringBootApplication
@EnableAsync
@EnableScheduling
public class ApprovalApplication {
    public static void main(String[] args) {
        SpringApplication.run(ApprovalApplication.class, args);
    }
}