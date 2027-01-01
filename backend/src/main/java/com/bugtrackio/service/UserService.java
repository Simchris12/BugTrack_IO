package com.bugtrackio.service;

import com.bugtrackio.dto.UserSummaryResponse;
import com.bugtrackio.model.Role;
import com.bugtrackio.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

//Provides read-only user lookup operations for assignment workflows.
@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<UserSummaryResponse> findAll(Role role) {
        var users = (role != null)
                ? userRepository.findByRoleOrderByNameAsc(role)
                : userRepository.findAllByOrderByNameAsc();

        return users.stream()
                .map(UserSummaryResponse::from)
                .toList();
    }
}