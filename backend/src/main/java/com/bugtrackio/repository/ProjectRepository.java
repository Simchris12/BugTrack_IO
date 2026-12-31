package com.bugtrackio.repository;

import com.bugtrackio.model.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

//Persistence access for software projects.
public interface ProjectRepository extends JpaRepository<Project, Long> {

    Optional<Project> findByCode(String code);

    boolean existsByCode(String code);
}