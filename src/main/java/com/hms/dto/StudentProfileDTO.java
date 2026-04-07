package com.hms.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StudentProfileDTO {
    // Student basic info
    private Long studentId;
    private String fullName;
    private String email;
    private String phone;
    private String gender;
    private String university;
    private String course;
    private String address;
    private String photoPath;
    
    // Room allocation info
    private boolean hasRoomAllocation;
    private String roomNumber;
    private String blockName;
    private String blockType;
    private String wardenName;
    private String wardenPhone;
    private LocalDate allocationDate;
    private Integer roomCapacity;
    private Integer currentOccupancy;
}
