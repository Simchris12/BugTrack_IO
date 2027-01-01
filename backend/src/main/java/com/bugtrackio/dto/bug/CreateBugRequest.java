package com.bugtrackio.dto.bug;

import com.bugtrackio.model.Severity;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

//Payload for reporting a new software bug.
public record CreateBugRequest(
        @NotBlank(message = "Bug title is required.")
        @Size(max = 200, message = "Bug title must not exceed 200 characters.")
        String title,

        @NotBlank(message = "Bug description is required.")
        @Size(max = 5000, message = "Bug description must not exceed 5000 characters.")
        String description,

        @NotNull(message = "Severity is required.")
        Severity severity,

        @NotNull(message = "Project ID is required.")
        Long projectId
) {
}