package com.edusprout.server.config;

import com.edusprout.server.model.Course;
import com.edusprout.server.repository.CourseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.List;

@Component
public class DatabaseInitializer implements CommandLineRunner {

    @Autowired
    private CourseRepository courseRepository;

    @Override
    public void run(String... args) throws Exception {
        if (courseRepository.count() == 0) {
            System.out.println("Seeding default courses into database...");
            List<Course> defaultCourses = Arrays.asList(
                new Course("MATHS", "Maths"),
                new Course("BIOLOGY", "Biology"),
                new Course("PHYSICS", "Physics"),
                new Course("CHEMISTRY", "Chemistry"),
                new Course("ZOOLOGY", "Zoology"),
                new Course("GEOGRAPHY", "Geography"),
                new Course("HISTORY", "History")
            );
            courseRepository.saveAll(defaultCourses);
            System.out.println("Courses seeded successfully.");
        }
    }
}
