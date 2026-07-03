package com.edusprout.server.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.File;
import java.nio.file.Files;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class UploadController {

    @PostMapping("/upload")
    public ResponseEntity<?> uploadFile(HttpServletRequest request, @RequestBody Map<String, String> body) {
        Long userId = (Long) request.getAttribute("userId");
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Unauthorized"));
        }

        String fileName = body.get("fileName");
        String fileData = body.get("fileData"); // Base64 data url

        if (fileName == null || fileData == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", "fileName and fileData are required"));
        }

        try {
            // Strip out data URL header if present (e.g., "data:image/png;base64,")
            String base64Content = fileData;
            if (base64Content.contains("base64,")) {
                base64Content = base64Content.substring(base64Content.indexOf("base64,") + 7);
            }

            // Decode base64 leniently using MIME decoder (handles newlines/whitespace)
            byte[] fileBytes = Base64.getMimeDecoder().decode(base64Content.trim());

            // Prepare safe unique filename
            String fileExt = "";
            int dotIdx = fileName.lastIndexOf('.');
            if (dotIdx != -1) {
                fileExt = fileName.substring(dotIdx);
            }
            String baseName = dotIdx != -1 ? fileName.substring(0, dotIdx) : fileName;
            
            String safeBaseName = baseName.replaceAll("[^a-zA-Z0-9]", "_");
            String uniquePrefix = UUID.randomUUID().toString().replace("-", "");
            String safeFileName = uniquePrefix + "-" + safeBaseName + fileExt;

            // Ensure directory exists
            File uploadsDir = new File("uploads");
            if (!uploadsDir.exists()) {
                uploadsDir.mkdirs();
            }

            // Write to disk
            File destFile = new File(uploadsDir, safeFileName);
            Files.write(destFile.toPath(), fileBytes);

            String fileUrl = "/uploads/" + safeFileName;
            return ResponseEntity.ok(Map.of("url", fileUrl));

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", "Failed to upload file"));
        }
    }
}
