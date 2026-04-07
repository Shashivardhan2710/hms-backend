package com.hms.service.impl;

import com.hms.dto.RoomAllocationRequest;
import com.hms.dto.RoomDTO;
import com.hms.entity.*;
import com.hms.exception.BadRequestException;
import com.hms.exception.ResourceNotFoundException;
import com.hms.repository.*;
import com.hms.service.RoomService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class RoomServiceImpl implements RoomService {
    
    private final RoomRepository roomRepository;
    private final RoomAllocationRepository allocationRepository;
    private final StudentRepository studentRepository;
    private final WardenRepository wardenRepository;
    private final BlockWardenRepository blockWardenRepository;
    private final BlockRepository blockRepository;
    private final com.hms.repository.WardenApplicationRepository wardenApplicationRepository;
    
    @Override
    public com.hms.dto.AdminDashboardStatsDTO getAdminDashboardStats() {
        long allocatedStudents = allocationRepository.countAllActiveAllocations();
        long totalBlocks = blockRepository.count();
        long totalRooms = roomRepository.count();
        long availableRooms = roomRepository.findAvailableRooms().size();
        long totalWardens = wardenRepository.count();
        long totalStudents = studentRepository.count();
        long unallocatedStudents = totalStudents - allocatedStudents;
        long pendingWardenApplications = wardenApplicationRepository.countByStatusPending();

        return com.hms.dto.AdminDashboardStatsDTO.builder()
            .totalStudents(totalStudents)
            .totalBlocks(totalBlocks)
            .totalRooms(totalRooms)
            .availableRooms(availableRooms)
            .totalWardens(totalWardens)
            .allocatedStudents(allocatedStudents)
            .unallocatedStudents(unallocatedStudents < 0 ? 0 : unallocatedStudents)
            .pendingWardenApplications(pendingWardenApplications)
            .pendingPayments(0L)
            .escalatedComplaints(0L)
            .build();
    }
    
    @Override
    public List<Map<String, Object>> getAdminAvailableRooms() {
        List<Room> availableRooms = roomRepository.findAvailableRooms();
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (Room room : availableRooms) {
            long currentOccupancy = roomRepository.countCurrentOccupancy(room.getRoomId());
            Map<String, Object> roomData = new HashMap<>();
            roomData.put("roomId", room.getRoomId());
            roomData.put("roomNumber", room.getRoomNumber());
            roomData.put("capacity", room.getCapacity());
            roomData.put("currentOccupancy", currentOccupancy);
            roomData.put("blockId", room.getBlock().getBlockId());
            roomData.put("blockName", room.getBlock().getBlockName());
            roomData.put("blockType", room.getBlock().getBlockType().name());
            result.add(roomData);
        }
        return result;
    }
    
    @Override
    public List<Map<String, Object>> getStudentsInRoom(Long roomId) {
        List<Student> students = allocationRepository.findActiveStudentsByRoomId(roomId);
        List<Map<String, Object>> result = new ArrayList<>();
        for (Student s : students) {
            Map<String, Object> dto = new HashMap<>();
            dto.put("studentId", s.getStudentId());
            dto.put("name", s.getFullName());
            dto.put("phone", s.getPhone());
            dto.put("email", s.getUser() != null ? s.getUser().getEmail() : "");
            dto.put("username", s.getUser() != null ? s.getUser().getUsername() : "");
            dto.put("course", s.getCourse());
            result.add(dto);
        }
        return result;
    }
    
    @Override
    public List<Map<String, Object>> getRoomsByBlock(Long blockId) {
        log.info("Fetching rooms for block ID: {}", blockId);
        
        List<Room> rooms = roomRepository.findByBlock_BlockId(blockId);
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (Room room : rooms) {
            long currentOccupancy = roomRepository.countCurrentOccupancy(room.getRoomId());
            
            Map<String, Object> roomData = new HashMap<>();
            roomData.put("roomId", room.getRoomId());
            roomData.put("roomNumber", room.getRoomNumber());
            roomData.put("capacity", room.getCapacity());
            roomData.put("currentOccupancy", currentOccupancy);
            
            result.add(roomData);
        }
        
        return result;
    }
    
    @Override
    public List<Map<String, Object>> getRoomAvailability() {
        log.info("Fetching room availability");
        
        List<Room> rooms = roomRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();
        
        for (Room room : rooms) {
            Long roomIdLong = room.getRoomId();
            long occupied = roomRepository.countCurrentOccupancy(roomIdLong != null ? roomIdLong : 0L);
            Integer capacity = room.getCapacity();
            long available = (capacity != null ? capacity : 0) - occupied;
            
            Map<String, Object> roomData = new HashMap<>();
            roomData.put("roomNumber", room.getRoomNumber());
            roomData.put("capacity", room.getCapacity());
            roomData.put("occupied", occupied);
            roomData.put("available", available);
            
            result.add(roomData);
        }
        
        return result;
    }
    
    @Override
    @Transactional
    public RoomAllocation allocateRoom(RoomAllocationRequest request) {
        log.info("Allocating room ID: {} to student ID: {} by warden ID: {}", 
                request.getRoomId(), request.getStudentId(), request.getWardenId());
        
        // Fetch entities
        Long requestStudentId = request.getStudentId();
        if (requestStudentId == null) {
            throw new BadRequestException("Student ID cannot be null");
        }
        Student student = studentRepository.findById(requestStudentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        
        Long requestRoomId = request.getRoomId();
        if (requestRoomId == null) {
            throw new BadRequestException("Room ID cannot be null");
        }
        Room room = roomRepository.findById(requestRoomId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
        
        Long requestWardenId = request.getWardenId();
        if (requestWardenId == null) {
            throw new BadRequestException("Warden ID cannot be null");
        }
        Warden warden = wardenRepository.findById(requestWardenId)
                .orElseThrow(() -> new ResourceNotFoundException("Warden not found"));
        
        // Check if student already has an active room allocation
        Long studentIdLong = student.getStudentId();
        Optional<RoomAllocation> existingAllocation = 
                allocationRepository.findActiveAllocationByStudentId(studentIdLong != null ? studentIdLong : 0L);
        
        if (existingAllocation.isPresent()) {
            throw new BadRequestException("Student already has an active room allocation");
        }
        
        // Check room capacity
        Long roomIdLong = room.getRoomId();
        long currentOccupancy = roomRepository.countCurrentOccupancy(roomIdLong != null ? roomIdLong : 0L);
        if (currentOccupancy >= room.getCapacity()) {
            throw new BadRequestException("Room is at full capacity");
        }
        
        // Check gender compatibility
        boolean genderMatch = (room.getBlock().getBlockType() == Block.BlockType.BOYS && 
                              student.getGender() == Student.Gender.MALE) ||
                             (room.getBlock().getBlockType() == Block.BlockType.GIRLS && 
                              student.getGender() == Student.Gender.FEMALE);
        
        if (!genderMatch) {
            throw new BadRequestException("Student gender does not match block type");
        }
        
        // Check if warden is assigned to this block
        BlockWarden blockWardenAssignment = blockWardenRepository
                .findByBlockIdAndWardenId(room.getBlock().getBlockId(), warden.getWardenId());
        
        if (blockWardenAssignment == null) {
            throw new BadRequestException("Warden is not assigned to this block");
        }
        
        // Create allocation
        RoomAllocation allocation = new RoomAllocation();
        allocation.setStudent(student);
        allocation.setRoom(room);
        allocation.setAllocatedBy(warden);
        allocation.setStartDate(LocalDate.now());
        allocation.setEndDate(null); // Active allocation
        
        allocation = allocationRepository.save(allocation);
        
        log.info("Room allocated successfully. Allocation ID: {}", allocation.getAllocationId());
        
        return allocation;
    }

    @Override
    @Transactional
    public Map<String, Object> addRoom(Long blockId, RoomDTO request) {
        log.info("Adding room {} to block {}", request.getRoomNumber(), blockId);
        
        if (request.getRoomNumber() == null || request.getRoomNumber().trim().isEmpty()) {
            throw new BadRequestException("Room number cannot be empty");
        }
        
        Block block = blockRepository.findById(blockId)
                .orElseThrow(() -> new ResourceNotFoundException("Block not found"));
                
        if (roomRepository.existsByBlock_BlockIdAndRoomNumber(blockId, request.getRoomNumber().trim())) {
            throw new BadRequestException("Room number " + request.getRoomNumber() + " already exists in this block");
        }
        
        Room room = new Room();
        room.setBlock(block);
        room.setRoomNumber(request.getRoomNumber().trim());
        
        int capacity = request.getCapacity() != null && request.getCapacity() > 0 ? request.getCapacity() : 3;
        if (capacity > 4) {
            throw new BadRequestException("Room capacity cannot exceed 4 beds");
        }
        room.setCapacity(capacity);
        
        room = roomRepository.save(room);
        
        Map<String, Object> response = new HashMap<>();
        response.put("roomId", room.getRoomId());
        response.put("roomNumber", room.getRoomNumber());
        response.put("capacity", room.getCapacity());
        response.put("currentOccupancy", 0);
        return response;
    }

    @Override
    @Transactional
    public void deleteRoom(Long roomId) {
        log.info("Deleting room {}", roomId);
        
        Room room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));
                
        long currentOccupancy = roomRepository.countCurrentOccupancy(roomId);
        if (currentOccupancy > 0) {
            throw new BadRequestException("Cannot delete room because it currently has " + currentOccupancy + " student(s) residing in it.");
        }
        
        roomRepository.delete(room);
    }
}
