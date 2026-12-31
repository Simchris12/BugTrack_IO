package com.bugtrackio.repository;

import com.bugtrackio.model.Bug;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

//Persistence access for bugs with dynamic filtering and fetch-graph optimization.
public interface BugRepository extends JpaRepository<Bug, Long>, JpaSpecificationExecutor<Bug> {

    @Override
    @EntityGraph(attributePaths = {"project", "reporter", "assignee"})
    Page<Bug> findAll(Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"project", "reporter", "assignee"})
    Page<Bug> findAll(Specification<Bug> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"project", "reporter", "assignee"})
    Optional<Bug> findWithDetailsById(Long id);
}