package com.bugtrackio.mapper;

import com.bugtrackio.dto.project.ProjectResponse;
import com.bugtrackio.model.Project;
import org.springframework.stereotype.Component;

//Maps {@link Project} domain entities to API response DTOs.
@Component
public class ProjectMapper {

    public ProjectResponse toResponse(Project project) {
        return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getCode(),
                project.getDescription(),
                project.getCreatedAt()
        );
    }
}