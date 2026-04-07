package com.hms.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@RestController
@RequestMapping("/api/files")
public class FileController {

    @Value("${file.upload.dir}")
    private String uploadDir;

    @GetMapping("/**")
    public ResponseEntity<Resource> serveFile(@RequestParam(value = "path", required = false) String paramPath,
                                               jakarta.servlet.http.HttpServletRequest request) {
        try {
            // Extract the file path from the URL after /api/files/
            String requestUri = request.getRequestURI();
            String prefix = "/api/files/";
            String relativePath = requestUri.contains(prefix)
                    ? requestUri.substring(requestUri.indexOf(prefix) + prefix.length())
                    : "";

            // Decode URL encoding
            relativePath = java.net.URLDecoder.decode(relativePath, "UTF-8");

            // Resolve against upload directory
            Path filePath = Paths.get(uploadDir).resolve(relativePath).normalize();

            // Security: ensure the resolved path is within the upload directory
            Path uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
            if (!filePath.toAbsolutePath().normalize().startsWith(uploadRoot)) {
                return ResponseEntity.status(403).build();
            }

            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                return ResponseEntity.notFound().build();
            }

            // Detect content type
            String contentType = Files.probeContentType(filePath);
            if (contentType == null) {
                contentType = "application/octet-stream";
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CACHE_CONTROL, "max-age=86400")
                    .body(resource);

        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}
