package com.hms.dto;

import com.hms.entity.Block;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class BlockDTO {
    private Long blockId;
    private String blockName;
    private Block.BlockType blockType;
    private Integer maxWardens;
    private Long currentWardens;
    private Long currentRooms;
    private Long totalCapacity;
    private Long totalStudents;
}
