package com.hms.repository;

import com.hms.entity.BlockWarden;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface BlockWardenRepository extends JpaRepository<BlockWarden, Long> {
    
    @Query("SELECT COUNT(bw) FROM BlockWarden bw WHERE bw.block.blockId = :blockId")
    long countByBlockId(@Param("blockId") Long blockId);
    
    @Query("SELECT bw FROM BlockWarden bw WHERE bw.warden.wardenId = :wardenId")
    List<BlockWarden> findByWardenId(@Param("wardenId") Long wardenId);
    
    @Query("SELECT bw FROM BlockWarden bw WHERE bw.block.blockId = :blockId AND bw.warden.wardenId = :wardenId")
    BlockWarden findByBlockIdAndWardenId(@Param("blockId") Long blockId, @Param("wardenId") Long wardenId);
}
