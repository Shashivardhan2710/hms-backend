package com.hms.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class WardenApplicationRequest {
    
    @NotBlank(message = "Full name is required")
    @Size(max = 100, message = "Full name must not exceed 100 characters")
    private String fullName;
    
    @NotBlank(message = "Username is required")
    @Size(min = 3, max = 50, message = "Username must be between 3 and 50 characters")
    private String username;
    
    

    @NotBlank(message = "Email is required")
    @Email(message = "Email must be valid")
    @Size(max = 100, message = "Email must not exceed 100 characters")
    private String email;
    
    @NotBlank(message = "Phone is required")
    @Pattern(regexp = "^[+]?[0-9]{10,15}$", message = "Phone number must be valid")
    private String phone;
    
    @NotBlank(message = "Gender is required")
    @Pattern(regexp = "MALE|FEMALE", message = "Gender must be MALE or FEMALE")
    private String gender;
    
    @NotNull(message = "Age is required")
    @Min(value = 21, message = "Age must be at least 21")
    @Max(value = 65, message = "Age must not exceed 65")
    private Integer age;
    
    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must be at least 8 characters")
    private String password;
    
    

    @Size(max = 50, message = "Qualification must not exceed 50 characters")
    private String qualification;
    
    @Min(value = 0, message = "Experience years cannot be negative")
    private Integer experienceYears;
    
    private String address;
    
    private String motivation;
    
    @NotNull(message = "Terms must be accepted")
    private Boolean termsAccepted;
}
