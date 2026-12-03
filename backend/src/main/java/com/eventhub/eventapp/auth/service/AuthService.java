package com.eventhub.eventapp.auth.service;

import com.eventhub.eventapp.auth.dto.*;
import com.eventhub.eventapp.auth.exception.UserAlreadyExistsException;
import com.eventhub.eventapp.auth.exception.InvalidCredentialsException;
import com.eventhub.eventapp.auth.service.model.LoginResult;
import com.eventhub.eventapp.auth.service.model.RegisterResult;
import com.eventhub.eventapp.auth.service.model.RefreshResult;
import com.eventhub.eventapp.auth.service.model.SessionTokens;
import com.eventhub.eventapp.user.domain.Role;
import com.eventhub.eventapp.user.domain.User;
import com.eventhub.eventapp.user.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final SessionService sessionService;

    public AuthService(UserRepository uRepository, PasswordEncoder pEncoder, SessionService sessionService) {
        this.passwordEncoder = pEncoder;
        this.userRepository = uRepository;
        this.sessionService = sessionService;
    }

    @Transactional
    public RegisterResult register(RegisterRequestDTO registerRequest, String userAgent) {
        if (this.userRepository.existsByEmail(registerRequest.email()) )
            throw new UserAlreadyExistsException("Email already taken");

        if(this.userRepository.existsByUsername(registerRequest.username()))
            throw new UserAlreadyExistsException("Username already taken");

        User createdUser = this.createUser(registerRequest);

        SessionTokens tokens = sessionService.openSession(createdUser.getId(), userAgent);
        return new RegisterResult(new RegisterResponseDTO(createdUser.getEmail(), createdUser.getUsername(),
                createdUser.getName(), createdUser.getSurname(), createdUser.getPhone(), tokens.accessToken()),
                tokens.refreshToken(), tokens.expiresAt());
    }

    @Transactional
    public LoginResult login(LoginRequestDTO loginRequestDTO, String userAgent) {
        User u = this.userRepository.findByEmail(loginRequestDTO.email())
                .orElseThrow(() -> new InvalidCredentialsException("Invalid email or password"));

        if (!this.passwordEncoder.matches(loginRequestDTO.password(), u.getPassword())) {
            throw new InvalidCredentialsException("Invalid email or password");
        }

        SessionTokens tokens = sessionService.openSession(u.getId(), userAgent);
        return new LoginResult(new LoginResponseDTO(u.getEmail(), u.getUsername(), u.getName(), u.getSurname(),
                u.getUserImg(), tokens.accessToken()), tokens.refreshToken(), tokens.expiresAt());
    }

    public RefreshResult refresh(String refreshToken) {
        SessionTokens tokens = sessionService.refresh(refreshToken);
        User user = tokens.user();
        return new RefreshResult(new RefreshResponseDTO(user.getEmail(), user.getUsername(), user.getName(),
                user.getSurname(), user.getUserImg(), tokens.accessToken()), tokens.refreshToken(), tokens.expiresAt());
    }




    private User createUser(RegisterRequestDTO registerRequest){
        User u = new User(registerRequest.email(), registerRequest.username(), registerRequest.name(), registerRequest.surname(), registerRequest.phone());
        u.setPassword(this.passwordEncoder.encode(registerRequest.password()));
        u.setRole(Role.USER);

       return this.userRepository.save(u);
    }
}
