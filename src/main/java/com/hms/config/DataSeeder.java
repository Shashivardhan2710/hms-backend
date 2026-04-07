package com.hms.config;

import com.hms.entity.User;
import com.hms.entity.Block;
import com.hms.entity.Room;
import com.hms.repository.UserRepository;
import com.hms.repository.BlockRepository;
import com.hms.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
@RequiredArgsConstructor
@Slf4j
public class DataSeeder {

    private final UserRepository userRepository;
    private final BlockRepository blockRepository;
    private final RoomRepository roomRepository;
    private final PasswordEncoder passwordEncoder;

    @Bean
    public CommandLineRunner initDatabase() {
        return args -> {
            log.info("Checking if admin user exists...");
            User admin = userRepository.findByUsername("admin").orElse(null);
            if (admin == null) {
                admin = new User();
                admin.setUsername("admin");
                admin.setEmail("admin@hostelstay.com");
                admin.setPasswordHash(passwordEncoder.encode("admin123"));
                admin.setRole(User.Role.ADMIN);

                userRepository.save(admin);
                log.info("Default Admin user created successfully (admin / admin123)");
            }

            log.info("Checking for blocks...");
            if (blockRepository.count() < 5) {
                log.info("Resetting blocks to ensure 5 blocks (3 BOYS, 2 GIRLS) exist...");
                blockRepository.deleteAll();

                Block blockA = new Block();
                blockA.setBlockName("A Block");
                blockA.setBlockType(Block.BlockType.GIRLS);
                blockA.setMaxWardens(3);

                Block blockB = new Block();
                blockB.setBlockName("B Block");
                blockB.setBlockType(Block.BlockType.GIRLS);
                blockB.setMaxWardens(3);

                Block blockC = new Block();
                blockC.setBlockName("C Block");
                blockC.setBlockType(Block.BlockType.BOYS);
                blockC.setMaxWardens(3);

                Block blockD = new Block();
                blockD.setBlockName("D Block");
                blockD.setBlockType(Block.BlockType.BOYS);
                blockD.setMaxWardens(3);

                Block blockE = new Block();
                blockE.setBlockName("E Block");
                blockE.setBlockType(Block.BlockType.BOYS);
                blockE.setMaxWardens(3);

                blockA = blockRepository.save(blockA);
                blockB = blockRepository.save(blockB);
                blockC = blockRepository.save(blockC);
                blockD = blockRepository.save(blockD);
                blockE = blockRepository.save(blockE);
                log.info("Default 5 blocks created successfully!");
                
                // Create rooms for each block
                log.info("Creating rooms for each block...");
                createRoomsForBlock(blockA, 10, 101); // A Block: Rooms 101-110
                createRoomsForBlock(blockB, 10, 201); // B Block: Rooms 201-210
                createRoomsForBlock(blockC, 10, 301); // C Block: Rooms 301-310
                createRoomsForBlock(blockD, 10, 401); // D Block: Rooms 401-410
                createRoomsForBlock(blockE, 10, 501); // E Block: Rooms 501-510
                log.info("Rooms created successfully for all blocks!");
            }
        };
    }
    
    private void createRoomsForBlock(Block block, int numberOfRooms, int startingRoomNumber) {
        for (int i = 0; i < numberOfRooms; i++) {
            Room room = new Room();
            room.setBlock(block);
            room.setRoomNumber(String.valueOf(startingRoomNumber + i));
            room.setCapacity(4); // 4 beds per room
            roomRepository.save(room);
        }
        log.info("Created {} rooms for {}", numberOfRooms, block.getBlockName());
    }
}
