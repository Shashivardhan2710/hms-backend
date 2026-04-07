package com.hms.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class VacantRoomDto {
    private Long roomId;
    private String roomNumber;
    private Integer capacity;
    private Integer availableBeds;
}
