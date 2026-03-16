package com.app.approval.util;

import com.app.approval.exception.BadRequestException;

import java.util.List;

public final class ProfanityValidator {

    private static final List<String> BAD_WORDS = List.of(
        "fuck", "shit", "bitch",
        "dm", "dmm", "dmz",
        "cc", "cặc", "lồn"
    );

    private ProfanityValidator() {
    }

    public static void validateClean(String fieldName, String value) {
        if (value == null || value.isBlank()) {
            return;
        }
        String lower = value.toLowerCase();
        for (String bad : BAD_WORDS) {
            if (lower.contains(bad)) {
                throw new BadRequestException(
                    "Field " + fieldName + " contains inappropriate language");
            }
        }
    }
}

