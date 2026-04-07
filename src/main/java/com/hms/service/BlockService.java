package com.hms.service;

import com.hms.dto.BlockDTO;
import java.util.List;

public interface BlockService {
    List<BlockDTO> getAllBlocksWithStats();
    BlockDTO addBlock(BlockDTO dto);
    void deleteBlock(Long blockId);
}
