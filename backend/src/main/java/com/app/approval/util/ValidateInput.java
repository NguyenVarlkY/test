package com.app.approval.util;

import com.app.approval.exception.BadRequestException;

import java.net.MalformedURLException;
import java.net.URL;

public final class ValidateInput {

    private ValidateInput() {
    }

    /**
     * Không cho phép chèn HTML / script vào các input text đơn giản.
     * Nếu phát hiện ký tự hoặc thẻ HTML nghi ngờ thì ném BadRequestException.
     */
    public static void validateNoHtml(String fieldName, String value) {
        if (value == null || value.isBlank()) {
            return;
        }
        String trimmed = value.trim();
        // Chặn thô tục các thẻ HTML / script phổ biến
        String lower = trimmed.toLowerCase();
        if (lower.contains("<script") ||
            lower.contains("</script") ||
            lower.contains("<iframe") ||
            lower.contains("<img") ||
            lower.contains("<svg") ||
            lower.contains("<object") ||
            lower.contains("<embed") ||
            lower.contains("<link") ||
            lower.contains("<style") ||
            lower.contains("javascript:") ||
            lower.contains("onerror=") ||
            lower.contains("onload=")) {
            throw new BadRequestException("Field " + fieldName + " must not contain HTML or script content");
        }
        // Chặn luôn ký tự '<' thô trong text (để tránh tự render HTML)
        if (trimmed.contains("<") || trimmed.contains(">")) {
            throw new BadRequestException("Field " + fieldName + " must not contain HTML markup");
        }
    }

    /**
     * Kiểm tra URL cho attachment / link: chỉ cho http/https,
     * không cho javascript:, data:, file:...
     */
    public static void validateSafeUrl(String fieldName, String value) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException("Field " + fieldName + " is required");
        }
        String trimmed = value.trim();
        try {
            URL url = new URL(trimmed);
            String protocol = url.getProtocol().toLowerCase();
            if (!protocol.equals("http") && !protocol.equals("https")) {
                throw new BadRequestException("Field " + fieldName + " must be http or https URL");
            }
        } catch (MalformedURLException e) {
            throw new BadRequestException("Field " + fieldName + " is not a valid URL");
        }
        String lower = trimmed.toLowerCase();
        if (lower.startsWith("javascript:") ||
            lower.startsWith("data:") ||
            lower.startsWith("file:")) {
            throw new BadRequestException("Field " + fieldName + " contains unsupported URL scheme");
        }
    }
}

