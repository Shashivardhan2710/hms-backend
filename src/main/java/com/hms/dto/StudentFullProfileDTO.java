package com.hms.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StudentFullProfileDTO {
    private Long studentId;
    private Long userId;
    private String fullName;
    private String username;
    private String email;
    private String phone;
    private String gender;
    private String university;
    private String course;
    private String address;
    private String idProofPath;
    private String photoPath;
    private LocalDateTime registeredAt;
    private boolean hasRoom;
    private String roomNumber;
    private String blockName;
    private String blockType;
    private String wardenName;
    private LocalDateTime allocationDate;
}
