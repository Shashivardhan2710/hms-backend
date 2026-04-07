package com.hms.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "WARDEN_APPLICATION")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class WardenApplication {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "application_id")
    private Long applicationId;
    
    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;
    
    @Column(name = "username", length = 50)
    private String username;
    
    @Column(name = "password_hash")
    private String passwordHash;
    
    @Column(name = "email", nullable = false, length = 100)
    private String email;
    
    @Column(name = "phone", nullable = false, length = 15)
    private String phone;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "gender", nullable = false)
    private Gender gender;
    
    @Column(name = "age", nullable = false)
    private Integer age;
    
    @Column(name = "qualification", length = 50)
    private String qualification;
    
    @Column(name = "experience_years")
    private Integer experienceYears;
    
    @Column(name = "address", columnDefinition = "TEXT")
    private String address;
    
    @Column(name = "motivation", columnDefinition = "TEXT")
    private String motivation;
    
    @Column(name = "id_proof_path")
    private String idProofPath;

    @Column(name = "photo_path")
    private String photoPath;

    @Column(name = "terms_accepted", nullable = false)
    private Boolean termsAccepted = false;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private Status status = Status.PENDING;
    
    @Column(name = "reviewed_by")
    private Long reviewedBy;
    
    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;
    
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
    
    public enum Gender {
        MALE, FEMALE
    }
    
    public enum Status {
        PENDING, APPROVED, REJECTED
    }
}
