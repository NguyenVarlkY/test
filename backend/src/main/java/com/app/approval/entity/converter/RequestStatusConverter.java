package com.app.approval.entity.converter;

import com.app.approval.entity.enums.RequestStatus;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/**
 * Persist enum as smallint (ordinal) so PostgreSQL column type matches and bind parameter is integer.
 */
@Converter(autoApply = false)
public class RequestStatusConverter implements AttributeConverter<RequestStatus, Integer> {

    @Override
    public Integer convertToDatabaseColumn(RequestStatus attribute) {
        return attribute == null ? null : attribute.ordinal();
    }

    @Override
    public RequestStatus convertToEntityAttribute(Integer dbData) {
        if (dbData == null) return null;
        RequestStatus[] values = RequestStatus.values();
        if (dbData < 0 || dbData >= values.length) return RequestStatus.DRAFT;
        return values[dbData];
    }
}
