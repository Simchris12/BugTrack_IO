package com.bugtrackio.dto.comment;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

//Payload for adding a discussion comment to a bug.
public record CreateCommentRequest(
        @NotBlank(message = "Comment content is required.")
        @Size(max = 3000, message = "Comment content must not exceed 3000 characters.")
        String content
) {
}
