package com.hms.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WardenWithBlockDTO {
    private Long wardenId;
    private String fullName;
    private String email;
    private String phone;
    private String gender;
    private Boolean isActive;
    private String assignedBlock; // Block name if assigned, null otherwise
    private Long assignedBlockId; // Block ID if assigned, null otherwise
}
