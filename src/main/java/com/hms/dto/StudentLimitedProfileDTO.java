package com.hms.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StudentLimitedProfileDTO {
    private Long studentId;
    private String fullName;
    private String phone;
    private String gender;
    private String university;
    private String course;
    private String photoPath;
    private boolean hasRoom;
    private String roomNumber;
    private String blockName;
}
