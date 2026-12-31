package com.bugtrackio.repository;

import com.bugtrackio.model.Evidence;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

//Persistence access for multimedia evidence metadata attached to bugs.
public interface EvidenceRepository extends JpaRepository<Evidence, Long> {

    List<Evidence> findByBugIdOrderByUploadedAtDesc(Long bugId);
}