package com.bugtrackio.dto.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

//Payload for creating a new software project.
public record CreateProjectRequest(
        @NotBlank(message = "Project name is required.")
        @Size(max = 120, message = "Project name must not exceed 120 characters.")
        String name,

        @NotBlank(message = "Project code is required.")
        @Size(min = 2, max = 20, message = "Project code must be between 2 and 20 characters.")
        @Pattern(
                regexp = "^[A-Za-z0-9_-]+$",
                message = "Project code may only contain letters, numbers, hyphens, and underscores."
        )
        String code,

        @Size(max = 2000, message = "Description must not exceed 2000 characters.")
        String description
) {
}