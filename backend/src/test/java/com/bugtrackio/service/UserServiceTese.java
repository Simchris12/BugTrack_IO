package com.bugtrackio.service;

import com.bugtrackio.dto.UserSummaryResponse;
import com.bugtrackio.model.Role;
import com.bugtrackio.model.User;
import com.bugtrackio.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private UserService userService;

    @Test
    void findAll_withRoleFilter_returnsFilteredUsersSortedByName() {
        User dev = new User("Ana Dev", "ana@bugtrack.io", "hashed", Role.DEVELOPER);
        when(userRepository.findByRoleOrderByNameAsc(Role.DEVELOPER)).thenReturn(List.of(dev));

        List<UserSummaryResponse> result = userService.findAll(Role.DEVELOPER);

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().name()).isEqualTo("Ana Dev");
        assertThat(result.getFirst().email()).isEqualTo("ana@bugtrack.io");
        assertThat(result.getFirst().role()).isEqualTo(Role.DEVELOPER);
        verify(userRepository).findByRoleOrderByNameAsc(Role.DEVELOPER);
        verifyNoMoreInteractions(userRepository);
    }

    @Test
    void findAll_withoutRoleFilter_returnsAllUsersSortedByName() {
        User tester = new User("Carlos QA", "carlos@bugtrack.io", "hashed", Role.TESTER);
        User admin = new User("Root Admin", "admin@bugtrack.io", "hashed", Role.ADMIN);
        when(userRepository.findAllByOrderByNameAsc()).thenReturn(List.of(tester, admin));

        List<UserSummaryResponse> result = userService.findAll(null);

        assertThat(result)
                .extracting(UserSummaryResponse::role)
                .containsExactly(Role.TESTER, Role.ADMIN);
        verify(userRepository).findAllByOrderByNameAsc();
        verifyNoMoreInteractions(userRepository);
    }
}