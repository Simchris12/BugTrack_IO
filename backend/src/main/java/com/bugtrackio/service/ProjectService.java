package com.bugtrackio.service;

import com.bugtrackio.dto.project.CreateProjectRequest;
import com.bugtrackio.dto.project.ProjectResponse;
import com.bugtrackio.dto.project.UpdateProjectRequest;
import com.bugtrackio.exception.DuplicateResourceException;
import com.bugtrackio.exception.ResourceNotFoundException;
import com.bugtrackio.mapper.ProjectMapper;
import com.bugtrackio.model.Project;
import com.bugtrackio.repository.ProjectRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

//Handles business logic for managing software projects.
@Service
public class ProjectService {

    private static final int MAX_PAGE_SIZE = 50;

    private final ProjectRepository projectRepository;
    private final ProjectMapper projectMapper;

    public ProjectService(ProjectRepository projectRepository, ProjectMapper projectMapper) {
        this.projectRepository = projectRepository;
        this.projectMapper = projectMapper;
    }

    @Transactional
    public ProjectResponse create(CreateProjectRequest request) {
        String normalizedCode = normalizeCode(request.code());

        if (projectRepository.existsByCode(normalizedCode)) {
            throw new DuplicateResourceException("Project code already exists: " + normalizedCode);
        }

        Project project = new Project(
                request.name().trim(),
                normalizedCode,
                normalizeDescription(request.description())
        );

        Project savedProject = projectRepository.save(project);
        return projectMapper.toResponse(savedProject);
    }

    @Transactional(readOnly = true)
    public Page<ProjectResponse> findAll(Pageable pageable) {
        Pageable safePageable = sanitizePageable(pageable);
        return projectRepository.findAll(safePageable).map(projectMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public ProjectResponse findById(Long id) {
        Project project = findProjectOrThrow(id);
        return projectMapper.toResponse(project);
    }

    @Transactional
    public ProjectResponse update(Long id, UpdateProjectRequest request) {
        Project project = findProjectOrThrow(id);
        project.setName(request.name().trim());
        project.setDescription(normalizeDescription(request.description()));

        Project updatedProject = projectRepository.save(project);
        return projectMapper.toResponse(updatedProject);
    }

    @Transactional
    public void delete(Long id) {
        Project project = findProjectOrThrow(id);
        projectRepository.delete(project);
    }

    private Project findProjectOrThrow(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + id));
    }

    private Pageable sanitizePageable(Pageable pageable) {
        int pageSize = Math.min(pageable.getPageSize(), MAX_PAGE_SIZE);
        return PageRequest.of(pageable.getPageNumber(), pageSize, pageable.getSort());
    }

    private String normalizeCode(String code) {
        return code.trim().toUpperCase(Locale.ROOT);
    }

    private String normalizeDescription(String description) {
        return description == null ? null : description.trim();
    }
}