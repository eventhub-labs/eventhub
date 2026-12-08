package com.eventhub.eventapp.user.service;

import com.eventhub.eventapp.user.dto.*;
import com.eventhub.eventapp.auth.exception.InvalidCredentialsException;
import com.eventhub.eventapp.auth.exception.UserAlreadyExistsException;
import com.eventhub.eventapp.common.exception.ErrorCode;
import org.springframework.dao.DataIntegrityViolationException;
import org.hibernate.exception.ConstraintViolationException;
import com.eventhub.eventapp.user.domain.User;
import com.eventhub.eventapp.user.exception.UserNotFoundException;
import com.eventhub.eventapp.user.repository.UserRepository;
import com.eventhub.eventapp.event.repository.EventRepository;
import com.eventhub.eventapp.user.exception.UserOwnsEventsException;
import org.springframework.core.io.Resource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;
import java.util.Objects;

@Service
public class UserService {
    private static final Logger log = LoggerFactory.getLogger(UserService.class);

    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserFileService fileService;
    private final TransactionTemplate cleanupTransaction;

    public UserService(UserRepository uRep, PasswordEncoder pEncoder, UserFileService fService,
                       PlatformTransactionManager transactionManager, EventRepository eventRepository) {
        this.userRepository = uRep;
        this.eventRepository = eventRepository;
        this.passwordEncoder = pEncoder;
        this.fileService = fService;
        this.cleanupTransaction = new TransactionTemplate(transactionManager);
        this.cleanupTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.cleanupTransaction.setReadOnly(true);
    }

    public PublicUserProfileResponseDTO getPublicProfileInfo(UUID id){
        User u = this.userRepository.findById(id).orElseThrow( () -> new UserNotFoundException("User does not exist" ) );
        return new PublicUserProfileResponseDTO(u.getUsername(), u.getName(), u.getSurname(), u.getUserImg(), u.getAboutMe(), u.getCreatedAt());
    }

    public FullProfileInfoResponseDTO getFullProfileInfo(UUID id){
        User u = this.userRepository.findById(id).orElseThrow( () -> new UserNotFoundException("User does not exist" ) );
        return new FullProfileInfoResponseDTO(u.getUsername(), u.getName(), u.getSurname(), u.getUserImg(), u.getPhone(), u.getEmail(), u.getAboutMe(), u.getCreatedAt());
    }

    @Transactional
    public FullProfileInfoResponseDTO modifyProfileInfo(UUID id, ModifyProfileRequestDTO modifyProfileRequestDTO){
        User u = this.userRepository.lockById(id).orElseThrow( () -> new UserNotFoundException("User does not exist" ) );

        String email = modifyProfileRequestDTO.email();

        if (email != null &&
                !email.equals(u.getEmail()) &&
                userRepository.existsByEmail(email)) {
            throw new UserAlreadyExistsException(ErrorCode.EMAIL_ALREADY_TAKEN, "Email already taken");
        }

        if (modifyProfileRequestDTO.username() != null &&
                !modifyProfileRequestDTO.username().equals(u.getUsername()) &&
                userRepository.existsByUsername(modifyProfileRequestDTO.username())) {
            throw new UserAlreadyExistsException(ErrorCode.USERNAME_ALREADY_TAKEN, "Username already taken");
        }

        if(email!=null)
            u.setEmail(email);

        if(modifyProfileRequestDTO.imgUrl()!=null)
            replaceImage(u, modifyProfileRequestDTO.imgUrl(), null);

        if(modifyProfileRequestDTO.name()!=null)
            u.setName(emptyToNull(modifyProfileRequestDTO.name()));

        if(modifyProfileRequestDTO.surname()!=null)
            u.setSurname(emptyToNull(modifyProfileRequestDTO.surname()));

        if(modifyProfileRequestDTO.phone()!=null)
            u.setPhone(emptyToNull(modifyProfileRequestDTO.phone()));

        if(modifyProfileRequestDTO.username()!=null)
            u.setUsername(modifyProfileRequestDTO.username());

        if(modifyProfileRequestDTO.aboutMe()!=null)
            u.setAboutMe(modifyProfileRequestDTO.aboutMe());

        try {
            userRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            // Another account can claim the same value after the existence checks.
            for (Throwable cause = ex; cause != null; cause = cause.getCause()) {
                if (cause instanceof ConstraintViolationException constraint) {
                    if ("users_email_key".equals(constraint.getConstraintName())) {
                        throw new UserAlreadyExistsException(ErrorCode.EMAIL_ALREADY_TAKEN, "Email already taken");
                    }
                    if ("users_username_key".equals(constraint.getConstraintName())) {
                        throw new UserAlreadyExistsException(ErrorCode.USERNAME_ALREADY_TAKEN, "Username already taken");
                    }
                }
            }
            throw ex;
        }

        return new FullProfileInfoResponseDTO(u.getUsername(), u.getName(), u.getSurname(), u.getUserImg(), u.getPhone(), u.getEmail(), u.getAboutMe(), u.getCreatedAt());
    }

    private static String emptyToNull(String value) {
        return value.isEmpty() ? null : value;
    }

    @Transactional
    public void modifyPassword(UUID id, ModifyPasswordRequestDTO requestDTO){
        User u = this.userRepository.lockById(id).orElseThrow(() -> new UserNotFoundException("User does not exist" ));

        if (!passwordEncoder.matches(requestDTO.currentPassword(), u.getPassword())) {
            throw new InvalidCredentialsException("Current password is incorrect");
        }

        u.setPassword(passwordEncoder.encode(requestDTO.newPassword()));
    }

    @Transactional
    public void deleteProfile(UUID id, DeleteAccountRequestDTO requestDTO){
        User u = this.userRepository.lockById(id).orElseThrow(() -> new UserNotFoundException("User does not exist" ));

        if (!passwordEncoder.matches(requestDTO.password(), u.getPassword())) {
            throw new InvalidCredentialsException("Password is incorrect");
        }

        if (eventRepository.existsByOwnerUserId(id)) {
            throw new UserOwnsEventsException();
        }
        replaceImage(u, null, null);
        this.userRepository.delete(u);
        this.userRepository.flush();
    }

    @Transactional
    public void modifyUserImg(UUID id, MultipartFile file){
        User u = this.userRepository.lockById(id).orElseThrow(() -> new UserNotFoundException("User does not exist" ));

        String path = this.fileService.saveFile(file);

        replaceImage(u, path, path);
    }

    @Transactional
    public void deleteUserImg(UUID id) {
        User user = userRepository.lockById(id)
                .orElseThrow(() -> new UserNotFoundException("User does not exist"));
        replaceImage(user, null, null);
    }

    private void replaceImage(User user, String replacement, String uploadedFile) {
        String previous = user.getUserImg();
        if (Objects.equals(previous, replacement)) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_COMMITTED) {
                    deleteUnusedImage(previous);
                } else if (status == STATUS_ROLLED_BACK) {
                    deleteUnusedImage(uploadedFile);
                }
            }
        });
        user.setUserImg(replacement);
    }

    private void deleteUnusedImage(String fileName) {
        if (fileName == null || fileName.isBlank()) {
            return;
        }
        try {
            // Read committed references in a fresh transaction after the profile transaction completes.
            cleanupTransaction.executeWithoutResult(status -> {
                if (!userRepository.existsByUserImg(fileName)) {
                    fileService.deleteFile(fileName);
                }
            });
        } catch (RuntimeException ex) {
            log.warn("Could not clean up a profile image after transaction completion", ex);
        }
    }

    public Resource getUserImg(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new UserNotFoundException("User does not exist")
                );

        return this.fileService.getFile(user.getUserImg());
    }
}
