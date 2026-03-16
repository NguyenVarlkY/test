package com.app.approval.entity.converter;

import com.app.approval.entity.enums.StepStatus;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Persist enum as smallint (ordinal) so PostgreSQL column type matches and bind parameter is integer.
 */
@Converter(autoApply = false)
public class StepStatusConverter implements AttributeConverter<StepStatus, Integer> {

    @Override
    public Integer convertToDatabaseColumn(StepStatus attribute) {
        return attribute == null ? null : attribute.ordinal();
    }

    @Override
    public StepStatus convertToEntityAttribute(Integer dbData) {
        if (dbData == null) return null;
        StepStatus[] values = StepStatus.values();
        if (dbData < 0 || dbData >= values.length) return StepStatus.PENDING;
        return values[dbData];
    }
}
