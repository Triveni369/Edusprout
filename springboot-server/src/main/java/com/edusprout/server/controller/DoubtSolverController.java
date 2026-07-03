package com.edusprout.server.controller;

import com.edusprout.server.service.DoubtSolverService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/doubt-solver")
public class DoubtSolverController {

    @Autowired
    private DoubtSolverService doubtSolverService;

    @PostMapping("/solve")
    public ResponseEntity<?> solveDoubt(@RequestBody Map<String, String> body) {
        String questionText = body.get("questionText");
        String fileName = body.get("fileName");
        String fileType = body.get("fileType");

        DoubtSolverService.DoubtResult result = doubtSolverService.getDoubtAnswer(questionText, fileName, fileType);
        return ResponseEntity.ok(result);
    }
}
