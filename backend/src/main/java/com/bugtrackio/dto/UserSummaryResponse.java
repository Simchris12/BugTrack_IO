package com.bugtrackio.dto;

import com.bugtrackio.model.Role;
import com.bugtrackio.model.User;

//Lightweight user representation for dropdowns and assignee selection.
public record UserSummaryResponse(
        Long id,
        String name,
        String email,
        Role role
) {
    public static UserSummaryResponse from(User user) {
        return new UserSummaryResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );
    }
}