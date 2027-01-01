package com.bugtrackio.repository;

import com.bugtrackio.model.Role;
import com.bugtrackio.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

//Persistence access for platform users.
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    List<User> findByRoleOrderByNameAsc(Role role);

    List<User> findAllByOrderByNameAsc();
}