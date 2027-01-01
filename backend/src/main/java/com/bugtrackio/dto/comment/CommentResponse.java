package com.bugtrackio.dto.comment;

import com.bugtrackio.model.Role;

import java.time.Instant;

//Public API representation of a comment attached to a bug.
public record CommentResponse(
        Long id,
        String content,
        Long bugId,
        Long authorId,
        String authorName,
        Role authorRole,
        Instant createdAt
) {
}
