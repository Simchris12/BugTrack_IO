package com.bugtrackio.repository;

import com.bugtrackio.model.Bug;
import com.bugtrackio.model.BugStatus;
import com.bugtrackio.model.Severity;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

//Builds dynamic JPA Specifications for filtering bugs by project, status, and severity.
public final class BugSpecifications {

    private BugSpecifications() {
    }

    public static Specification<Bug> withFilters(Long projectId, BugStatus status, Severity severity) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (projectId != null) {
                predicates.add(cb.equal(root.get("project").get("id"), projectId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (severity != null) {
                predicates.add(cb.equal(root.get("severity"), severity));
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}