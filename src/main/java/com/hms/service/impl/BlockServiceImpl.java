package com.hms.service.impl;

import com.hms.dto.BlockDTO;
import com.hms.entity.Block;
import com.hms.repository.BlockRepository;
import com.hms.repository.BlockWardenRepository;
import com.hms.repository.RoomRepository;
import com.hms.service.BlockService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;
import com.hms.exception.BadRequestException;
import com.hms.exception.ResourceNotFoundException;
import com.hms.repository.RoomAllocationRepository;

@Service
@RequiredArgsConstructor
public class BlockServiceImpl implements BlockService {

    private final BlockRepository blockRepository;
    private final BlockWardenRepository blockWardenRepository;
    private final RoomRepository roomRepository;
    private final RoomAllocationRepository roomAllocationRepository;

    @Override
    public List<BlockDTO> getAllBlocksWithStats() {
        List<Block> blocks = blockRepository.findAll();
        
        return blocks.stream().map(block -> {
            long currentWardens = blockWardenRepository.countByBlockId(block.getBlockId());
            
            List<com.hms.entity.Room> rooms = roomRepository.findByBlock_BlockId(block.getBlockId());
            long currentRooms = rooms.size();
            long totalCapacity = rooms.stream().mapToLong(com.hms.entity.Room::getCapacity).sum();
            long totalStudents = rooms.stream()
                .mapToLong(room -> roomRepository.countCurrentOccupancy(room.getRoomId()))
                .sum();
            
            return BlockDTO.builder()
                    .blockId(block.getBlockId())
                    .blockName(block.getBlockName())
                    .blockType(block.getBlockType())
                    .maxWardens(block.getMaxWardens())
                    .currentWardens(currentWardens)
                    .currentRooms(currentRooms)
                    .totalCapacity(totalCapacity)
                    .totalStudents(totalStudents)
                    .build();
        }).collect(Collectors.toList());
    }

    @Override
    public BlockDTO addBlock(BlockDTO dto) {
        if (dto.getBlockName() == null || dto.getBlockName().trim().isEmpty()) {
            throw new BadRequestException("Block name cannot be empty");
        }
        if (dto.getBlockType() == null) {
            throw new BadRequestException("Block type cannot be empty");
        }

        Block block = new Block();
        block.setBlockName(dto.getBlockName().trim());
        block.setBlockType(dto.getBlockType());
        
        int maxW = dto.getMaxWardens() != null && dto.getMaxWardens() > 0 ? dto.getMaxWardens() : 3;
        if (maxW > 10) {
            throw new BadRequestException("Maximum wardens cannot exceed 10");
        }
        block.setMaxWardens(maxW);

        block = blockRepository.save(block);

        return BlockDTO.builder()
                .blockId(block.getBlockId())
                .blockName(block.getBlockName())
                .blockType(block.getBlockType())
                .maxWardens(block.getMaxWardens())
                .currentWardens(0L)
                .currentRooms(0L)
                .build();
    }

    @Override
    public void deleteBlock(Long blockId) {
        Block block = blockRepository.findById(blockId)
                .orElseThrow(() -> new ResourceNotFoundException("Block not found"));

        long activeStudents = roomAllocationRepository.countActiveAllocationsByBlockId(blockId);
        if (activeStudents > 0) {
            throw new BadRequestException("Cannot delete block. There are " + activeStudents + " active students residing in this block.");
        }

        long assignedWardens = blockWardenRepository.countByBlockId(blockId);
        if (assignedWardens > 0) {
            throw new BadRequestException("Cannot delete block. There are " + assignedWardens + " wardens currently assigned to this block.");
        }

        blockRepository.delete(block);
    }
}
