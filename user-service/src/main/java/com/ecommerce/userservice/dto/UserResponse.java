package com.ecommerce.userservice.dto;

import com.ecommerce.userservice.entity.User;
import java.time.LocalDateTime;

public record UserResponse(
        Long id, String name, String email, String phone, String address, String role, LocalDateTime createdAt
) {
    public static UserResponse fromEntity(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getPhone(), user.getAddress(), user.getRole(), user.getCreatedAt());
    }
}
