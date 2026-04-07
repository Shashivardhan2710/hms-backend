package com.hms.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class BlockWardenAssignmentRequest {
    
    @NotNull(message = "Warden ID is required")
    private Long wardenId;
    
    @NotNull(message = "Block ID is required")
    private Long blockId;
}
