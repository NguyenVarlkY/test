package com.app.approval.controller;

import com.app.approval.dto.response.UserResponse;
import com.app.approval.service.UserService;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

class AdminControllerTest {

    @Test
    void getUsers_withNullSpecification_shouldNotThrow() {
        UserService userService = Mockito.mock(UserService.class);
        AdminController controller = new AdminController(userService);

        Page<UserResponse> page = new PageImpl<>(List.of());
        when(userService.searchUsers(any(), any(), any(), any(Pageable.class))).thenReturn(page);

        var result = controller.getUsers(null, null, null, PageRequest.of(0, 10));

        assertNotNull(result);
        assertNotNull(result.getData());
    }
}

