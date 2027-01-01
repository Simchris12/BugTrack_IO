package com.bugtrackio.service;

import com.bugtrackio.dto.comment.CommentResponse;
import com.bugtrackio.dto.comment.CreateCommentRequest;
import com.bugtrackio.exception.ResourceNotFoundException;
import com.bugtrackio.mapper.CommentMapper;
import com.bugtrackio.model.Bug;
import com.bugtrackio.model.Comment;
import com.bugtrackio.model.User;
import com.bugtrackio.repository.BugRepository;
import com.bugtrackio.repository.CommentRepository;
import com.bugtrackio.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

//Handles business logic for creating and listing bug discussion comments.
@Service
public class CommentService {

    private static final int MAX_PAGE_SIZE = 50;

    private final CommentRepository commentRepository;
    private final BugRepository bugRepository;
    private final UserRepository userRepository;
    private final CommentMapper commentMapper;

    public CommentService(
            CommentRepository commentRepository,
            BugRepository bugRepository,
            UserRepository userRepository,
            CommentMapper commentMapper
    ) {
        this.commentRepository = commentRepository;
        this.bugRepository = bugRepository;
        this.userRepository = userRepository;
        this.commentMapper = commentMapper;
    }

    @Transactional
    public CommentResponse create(Long bugId, CreateCommentRequest request, Long authorId) {
        Bug bug = bugRepository.findById(bugId)
                .orElseThrow(() -> new ResourceNotFoundException("Bug not found with id: " + bugId));

        User author = userRepository.findById(authorId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + authorId));

        Comment comment = new Comment(request.content().trim(), bug, author);
        Comment savedComment = commentRepository.save(comment);
        return commentMapper.toResponse(savedComment);
    }

    @Transactional(readOnly = true)
    public Page<CommentResponse> findByBugId(Long bugId, Pageable pageable) {
        if (!bugRepository.existsById(bugId)) {
            throw new ResourceNotFoundException("Bug not found with id: " + bugId);
        }

        Pageable safePageable = sanitizePageable(pageable);
        return commentRepository.findByBugIdOrderByCreatedAtAsc(bugId, safePageable)
                .map(commentMapper::toResponse);
    }

    private Pageable sanitizePageable(Pageable pageable) {
        int pageSize = Math.min(pageable.getPageSize(), MAX_PAGE_SIZE);
        return PageRequest.of(pageable.getPageNumber(), pageSize, pageable.getSort());
    }
}