package com.hms.service;

import com.hms.dto.BlockWardenAssignmentRequest;
import com.hms.entity.BlockWarden;

public interface BlockWardenService {
    BlockWarden assignWardenToBlock(BlockWardenAssignmentRequest request);
}
