package com.bugtrackio.mapper;

import com.bugtrackio.dto.comment.CommentResponse;
import com.bugtrackio.model.Comment;
import org.springframework.stereotype.Component;

//Maps {@link Comment} domain entities to API response DTOs.
@Component
public class CommentMapper {

    public CommentResponse toResponse(Comment comment) {
        return new CommentResponse(
                comment.getId(),
                comment.getContent(),
                comment.getBug().getId(),
                comment.getAuthor().getId(),
                comment.getAuthor().getName(),
                comment.getAuthor().getRole(),
                comment.getCreatedAt()
        );
    }
}