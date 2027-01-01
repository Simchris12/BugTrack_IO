package com.bugtrackio.controller;

import com.bugtrackio.dto.UserSummaryResponse;
import com.bugtrackio.model.Role;
import com.bugtrackio.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

//Exposes read-only endpoints for looking up platform users.
@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<UserSummaryResponse>> findAll(
            @RequestParam(required = false) Role role
    ) {
        return ResponseEntity.ok(userService.findAll(role));
    }
}