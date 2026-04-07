package com.hms.dto;

import lombok.Data;

@Data
public class RoomChangeRequestDto {
    private Long id;
    private Long requestedRoomId;
    private String reason;
    
    // Response fields
    private String studentName;
    private String studentIdStr;
    private String contact;
    private String currentRoomNumber;
    private String requestedRoomNumber;
    private String status;
    private String requestDate;
}
