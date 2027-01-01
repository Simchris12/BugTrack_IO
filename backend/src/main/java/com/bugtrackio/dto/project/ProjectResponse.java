package com.bugtrackio.dto.project;

import java.time.Instant;

//Public API representation of a software project.
public record ProjectResponse(
        Long id,
        String name,
        String code,
        String description,
        Instant createdAt
) {
}