package com.hms.service.impl;

import com.hms.dto.BlockWardenAssignmentRequest;
import com.hms.entity.Block;
import com.hms.entity.BlockWarden;
import com.hms.entity.Warden;
import com.hms.exception.BadRequestException;
import com.hms.exception.ResourceNotFoundException;
import com.hms.repository.BlockRepository;
import com.hms.repository.BlockWardenRepository;
import com.hms.repository.WardenRepository;
import com.hms.service.BlockWardenService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class BlockWardenServiceImpl implements BlockWardenService {

    private final BlockWardenRepository blockWardenRepository;
    private final BlockRepository blockRepository;
    private final WardenRepository wardenRepository;

    @Override
    @Transactional
    public BlockWarden assignWardenToBlock(BlockWardenAssignmentRequest request) {
        log.info("Assigning warden ID: {} to block ID: {}", request.getWardenId(), request.getBlockId());

        // Fetch block and warden
        Long requestBlockId = request.getBlockId();
        if (requestBlockId == null) {
            throw new BadRequestException("Block ID cannot be null");
        }
        Block block = blockRepository.findById(requestBlockId)
                .orElseThrow(() -> new ResourceNotFoundException("Block not found"));

        Long requestWardenId = request.getWardenId();
        if (requestWardenId == null) {
            throw new BadRequestException("Warden ID cannot be null");
        }
        Warden warden = wardenRepository.findById(requestWardenId)
                .orElseThrow(() -> new ResourceNotFoundException("Warden not found"));

        // Check if block already has maximum wardens
        Long blockIdLong = block.getBlockId();
        long currentWardenCount = blockWardenRepository.countByBlockId(blockIdLong != null ? blockIdLong : 0L);
        if (currentWardenCount >= block.getMaxWardens()) {
            throw new BadRequestException(
                    "Block already has maximum number of wardens (" + block.getMaxWardens() + ")");
        }

        // Check gender compatibility
        boolean genderMatch = (block.getBlockType() == Block.BlockType.BOYS && warden.getGender() == Warden.Gender.MALE)
                ||
                (block.getBlockType() == Block.BlockType.GIRLS && warden.getGender() == Warden.Gender.FEMALE);

        if (!genderMatch) {
            throw new BadRequestException("Warden gender does not match block type. " +
                    block.getBlockType() + " blocks require " +
                    (block.getBlockType() == Block.BlockType.BOYS ? "MALE" : "FEMALE") + " wardens");
        }

        // Check if warden is already assigned to this exact block
        BlockWarden existingForThisBlock = blockWardenRepository.findByBlockIdAndWardenId(block.getBlockId(),
                warden.getWardenId());
        if (existingForThisBlock != null) {
            throw new BadRequestException("Warden is already assigned to this block");
        }

        // Check if warden has any existing assignment to update, or create a new one
        List<BlockWarden> existingAssignments = blockWardenRepository.findByWardenId(warden.getWardenId());
        BlockWarden assignment;

        if (!existingAssignments.isEmpty()) {
            assignment = existingAssignments.get(0); // Take the first assignment
            assignment.setBlock(block); // Update to new block
            log.info("Updating existing assignment for Warden {} to new Block {}", warden.getWardenId(),
                    block.getBlockId());
        } else {
            assignment = new BlockWarden();
            assignment.setBlock(block);
            assignment.setWarden(warden);
            log.info("Creating new assignment for Warden {} to Block {}", warden.getWardenId(), block.getBlockId());
        }

        assignment = blockWardenRepository.save(assignment);
        log.info("Warden assigned to block successfully. Assignment ID: {}", assignment.getAssignmentId());

        return assignment;
    }
}
