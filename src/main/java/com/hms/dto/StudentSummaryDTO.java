package com.hms.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StudentSummaryDTO {
    private Long studentId;
    private Long userId;
    private String fullName;
    private String username;
    private String email;
    private String phone;
    private String gender;
    private String university;
    private String course;
    private LocalDateTime createdAt;
    private String roomNumber;
    private String blockName;
    private boolean hasRoom;
    private boolean adminSeen;
}
