package com.hms.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "STUDENT")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Student {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "student_id")
    private Long studentId;
    
    @OneToOne
    @JoinColumn(name = "user_id", nullable = false)
    @org.hibernate.annotations.OnDelete(action = org.hibernate.annotations.OnDeleteAction.CASCADE)
    private User user;
    
    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;
    
    @Column(name = "phone", nullable = false, length = 15)
    private String phone;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "gender", nullable = false)
    private Gender gender;
    
    @Column(name = "university", length = 100)
    private String university;
    
    @Column(name = "course", length = 100)
    private String course;
    
    @Column(name = "address", columnDefinition = "TEXT")
    private String address;
    
    @Column(name = "id_proof_path")
    private String idProofPath;

    @Column(name = "photo_path")
    private String photoPath;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "admin_seen", nullable = false)
    private Boolean adminSeen = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;
    
    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
    
    public enum Gender {
        MALE, FEMALE
    }
}
