package com.ecommerce.userservice.service;

import com.ecommerce.userservice.dto.*;
import com.ecommerce.userservice.entity.User;
import com.ecommerce.userservice.exception.*;
import com.ecommerce.userservice.repository.UserRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class UserService {
    private final UserRepository repository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public UserService(UserRepository repository) { this.repository = repository; }

    public UserResponse registerUser(UserRegistrationRequest request) {
        if (repository.existsByEmailIgnoreCase(request.email())) throw new DuplicateEmailException(request.email());
        User user = new User();
        user.setName(request.name());
        user.setEmail(request.email().toLowerCase());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setPhone(request.phone());
        user.setAddress(request.address());
        user.setRole(request.role() != null && !request.role().isBlank() ? request.role() : "CUSTOMER");
        return UserResponse.fromEntity(repository.save(user));
    }

    public UserResponse login(LoginRequest request) {
        User user = repository.findByEmailIgnoreCase(request.email()).orElseThrow(InvalidCredentialsException::new);
        if (!passwordEncoder.matches(request.password(), user.getPassword())) throw new InvalidCredentialsException();
        return UserResponse.fromEntity(user);
    }

    public List<UserResponse> getAllUsers() { return repository.findAll().stream().map(UserResponse::fromEntity).toList(); }
    public UserResponse getUserById(Long id) { return UserResponse.fromEntity(findEntityById(id)); }

    public UserResponse updateUser(Long id, UserUpdateRequest request) {
        User user = findEntityById(id);
        if (!user.getEmail().equalsIgnoreCase(request.email()) && repository.existsByEmailIgnoreCase(request.email())) {
            throw new DuplicateEmailException(request.email());
        }
        user.setName(request.name()); user.setEmail(request.email().toLowerCase());
        user.setPhone(request.phone()); user.setAddress(request.address());
        return UserResponse.fromEntity(repository.save(user));
    }

    public void deleteUser(Long id) { repository.delete(findEntityById(id)); }

    private User findEntityById(Long id) { return repository.findById(id).orElseThrow(() -> new UserNotFoundException(id)); }
}
