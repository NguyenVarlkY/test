package com.app.approval.entity.enums;

/**
 * Trạng thái của một bước duyệt trong approval_steps.
 *
 * PENDING  – ordinal 0, đến lượt, đang chờ approver xử lý
 * APPROVED – ordinal 1, approver đã duyệt
 * REJECTED – ordinal 2, approver từ chối → request REJECTED
 * SKIPPED  – ordinal 3, bị bỏ qua vì bước trước REJECTED
 * WAITING  – ordinal 4, chưa đến lượt (bước 2+ bắt đầu ở đây)
 *
 * Lưu ý: status hiện được lưu dạng STRING trong DB (varchar), không dựa vào ordinal.
 */
public enum StepStatus {
    PENDING,
    APPROVED,
    REJECTED,
    SKIPPED,
    WAITING
}
