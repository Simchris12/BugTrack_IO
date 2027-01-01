package com.bugtrackio.controller;

import com.bugtrackio.dto.comment.CommentResponse;
import com.bugtrackio.dto.comment.CreateCommentRequest;
import com.bugtrackio.security.CustomUserDetails;
import com.bugtrackio.service.CommentService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

//REST endpoints for creating and retrieving comments on a specific bug.
@RestController
@RequestMapping("/api/v1/bugs/{bugId}/comments")
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @PostMapping
    public ResponseEntity<CommentResponse> create(
            @PathVariable Long bugId,
            @Valid @RequestBody CreateCommentRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        CommentResponse created = commentService.create(bugId, request, currentUser.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public Page<CommentResponse> findByBugId(
            @PathVariable Long bugId,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return commentService.findByBugId(bugId, pageable);
    }
}