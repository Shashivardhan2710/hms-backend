package com.hms.service.impl;

import com.hms.dto.LoginRequest;
import com.hms.dto.LoginResponse;
import com.hms.entity.Student;
import com.hms.entity.User;
import com.hms.entity.Warden;
import com.hms.exception.BadRequestException;
import com.hms.repository.StudentRepository;
import com.hms.repository.UserRepository;
import com.hms.repository.WardenRepository;
import com.hms.service.AuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthServiceImpl implements AuthService {
    
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final WardenRepository wardenRepository;
    private final StudentRepository studentRepository;
    
    @Override
    public LoginResponse login(LoginRequest request) {
        log.info("Login attempt for username: {}", request.getUsername());
        
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new BadRequestException("Invalid username or password"));
        
        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            log.warn("Failed login attempt for username: {}", request.getUsername());
            throw new BadRequestException("Invalid username or password");
        }
        
        log.info("Successful login for username: {} with role: {}", user.getUsername(), user.getRole());
        
        // Get gender based on role
        String gender = null;
        if (user.getRole() == User.Role.WARDEN) {
            Warden warden = wardenRepository.findByUser_UserId(user.getUserId()).orElse(null);
            if (warden != null) {
                if (Boolean.FALSE.equals(warden.getIsActive())) {
                    log.warn("Blocked login for deactivated warden ID: {}", warden.getWardenId());
                    throw new BadRequestException("This warden account has been deactivated. Please contact the administration.");
                }
                gender = warden.getGender().name();
            }
        } else if (user.getRole() == User.Role.STUDENT) {
            Student student = studentRepository.findByUser_UserId(user.getUserId()).orElse(null);
            if (student != null) {
                if (Boolean.FALSE.equals(student.getIsActive())) {
                    log.warn("Blocked login for deactivated student ID: {}", student.getStudentId());
                    throw new BadRequestException("This account has been deactivated. Please contact the administration.");
                }
                gender = student.getGender().name();
            }
        }
        
        return new LoginResponse(
                user.getUserId(),
                user.getUsername(),
                user.getRole().name(),
                gender
        );
    }
}
