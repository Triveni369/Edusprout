package com.edusprout.server.service;

import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.List;
import java.util.regex.Pattern;

@Service
public class DoubtSolverService {

    public static class DoubtResult {
        public String subject;
        public String title;
        public List<String> explanation;
        public List<ImportantQuestion> importantQuestions;

        public DoubtResult(String subject, String title, List<String> explanation, List<ImportantQuestion> importantQuestions) {
            this.subject = subject;
            this.title = title;
            this.explanation = explanation;
            this.importantQuestions = importantQuestions;
        }
    }

    public static class ImportantQuestion {
        public String question;
        public String answer;

        public ImportantQuestion(String question, String answer) {
            this.question = question;
            this.answer = answer;
        }
    }

    public DoubtResult getDoubtAnswer(String questionText, String fileName, String fileType) {
        String query = (questionText != null ? questionText : "").toLowerCase().trim();
        String name = (fileName != null ? fileName : "").toLowerCase().trim();

        // 1. Math formulas check
        for (AcademicDatabase.DatabaseItem item : AcademicDatabase.mathFormulas) {
            boolean match = false;
            for (String keyword : item.keywords) {
                if (keyword.matches("^[a-zA-Z0-9\\s]+$")) {
                    Pattern pattern = Pattern.compile("\\b" + Pattern.quote(keyword) + "\\b", Pattern.CASE_INSENSITIVE);
                    if (pattern.matcher(query).find() || pattern.matcher(name).find()) {
                        match = true;
                        break;
                    }
                } else {
                    if (query.contains(keyword.toLowerCase()) || name.contains(keyword.toLowerCase())) {
                        match = true;
                        break;
                    }
                }
            }

            if (match) {
                String subject = "Maths";
                if (item.classes.contains("Basics") && !item.topic.matches("(?i).*(Addition|Subtraction|Multiplication|Division|Property).*")) {
                    subject = "General";
                }
                if (item.classes.contains("Conversions")) {
                    subject = "General";
                }
                
                List<ImportantQuestion> questions = Arrays.asList(
                    new ImportantQuestion(item.practiceQuestion, item.practiceAnswer),
                    new ImportantQuestion("What is the standard formula or rule for " + item.topic + "?", "The formula is: " + item.formula)
                );

                return new DoubtResult(subject, item.topic + " (" + item.classes + ")", item.details, questions);
            }
        }

        // 1b. Telugu letters check
        for (AcademicDatabase.DatabaseItem item : AcademicDatabase.teluguLetters) {
            boolean match = false;
            for (String keyword : item.keywords) {
                if (keyword.matches("^[a-zA-Z0-9\\s]+$")) {
                    Pattern pattern = Pattern.compile("\\b" + Pattern.quote(keyword) + "\\b", Pattern.CASE_INSENSITIVE);
                    if (pattern.matcher(query).find() || pattern.matcher(name).find()) {
                        match = true;
                        break;
                    }
                } else {
                    if (query.contains(keyword.toLowerCase()) || name.contains(keyword.toLowerCase())) {
                        match = true;
                        break;
                    }
                }
            }

            if (match) {
                List<ImportantQuestion> questions = Arrays.asList(
                    new ImportantQuestion(item.practiceQuestion, item.practiceAnswer),
                    new ImportantQuestion("What is the full list or symbol guide for " + item.topic + "?", item.formula)
                );
                return new DoubtResult("Telugu", item.topic, item.details, questions);
            }
        }

        // 2. Math general check
        if (query.contains("math") || query.contains("solve") || query.contains("+") ||
            query.contains("-") || query.contains("*") || query.contains("/") ||
            query.contains("=") || query.contains("algebra") || query.contains("trig") ||
            name.contains("math") || name.contains("calc") || name.contains("algebra") || name.contains("geometry")) {
            
            return new DoubtResult(
                "Maths", 
                "Math Problem Step-by-Step Solution",
                Arrays.asList(
                    "Identify the arithmetic operators and equations in the question. We analyze the algebraic relationships.",
                    "Simplify step-by-step: If you have an equation like 2x + 5 = 15, subtract 5 from both sides to isolate the variable: 2x = 10.",
                    "Solve for the variable: Divide both sides by 2 to find x = 5. Keep both sides balanced.",
                    "Verify: Plug the value back into the original equation (e.g., 2(5) + 5 = 15) to confirm it is correct."
                ),
                Arrays.asList(
                    new ImportantQuestion("Solve step-by-step: 3x + 9 = 27.", "Subtract 9 from both sides: 3x = 18. Then divide by 3: x = 6. Verification: 3(6) + 9 = 18 + 9 = 27."),
                    new ImportantQuestion("Explain the difference between a variable and a constant.", "A variable represents an unknown value (like x or y) that can change. A constant is a fixed number (like 5 or 9) that stays the same.")
                )
            );
        }

        // Biology general check
        if (query.contains("biology") || query.contains("cell") || query.contains("photosynthesis") ||
            query.contains("plant") || query.contains("animal") || query.contains("mitosis") ||
            query.contains("dna") || query.contains("organism") ||
            name.contains("biology") || name.contains("bio")) {
            
            return new DoubtResult(
                "Biology",
                "Biology & Life Sciences Foundations",
                Arrays.asList(
                    "Identify biological systems and organism structures. Analyze life processes.",
                    "Study cell theory: All living organisms are composed of cells as the basic unit of life.",
                    "Understand photosynthesis: How green plants convert light energy into chemical energy (glucose).",
                    "Analyze cell division: Master the stages of Mitosis (Prophase, Metaphase, Anaphase, Telophase)."
                ),
                Arrays.asList(
                    new ImportantQuestion("What is the definition of photosynthesis?", "Photosynthesis is the process by which green plants and some other organisms use sunlight to synthesize nutrients from carbon dioxide and water."),
                    new ImportantQuestion("What are the main stages of mitosis?", "Mitosis consists of four main stages: Prophase, Metaphase, Anaphase, and Telophase.")
                )
            );
        }

        // Physics general check
        if (query.contains("physics") || query.contains("gravity") || query.contains("force") ||
            query.contains("motion") || query.contains("energy") || query.contains("light") ||
            query.contains("wave") || query.contains("speed") || query.contains("velocity") || query.contains("newton") ||
            name.contains("physics") || name.contains("phys")) {
            
            return new DoubtResult(
                "Physics",
                "Physics & Laws of Nature",
                Arrays.asList(
                    "Identify physical quantities, forces, and motion principles.",
                    "Study Newton's Laws of Motion: Inertia (1st), Force = Mass x Acceleration (2nd), Action-Reaction (3rd).",
                    "Analyze gravity: The universal force of attraction acting between all matter.",
                    "Understand energy conservation: Energy cannot be created or destroyed, only transformed."
                ),
                Arrays.asList(
                    new ImportantQuestion("State Newton's Second Law of Motion.", "The acceleration of an object is directly proportional to the net force acting on it and inversely proportional to its mass (F = ma)."),
                    new ImportantQuestion("What is the speed of light in a vacuum?", "The speed of light in a vacuum is approximately 3.00 x 10^8 meters per second (300,000 km/s).")
                )
            );
        }

        // Chemistry general check
        if (query.contains("chemistry") || query.contains("atom") || query.contains("molecule") ||
            query.contains("element") || query.contains("reaction") || query.contains("acid") ||
            query.contains("base") || query.contains("chemical") || query.contains("bond") ||
            name.contains("chemistry") || name.contains("chem")) {
            
            return new DoubtResult(
                "Chemistry",
                "Chemistry & Properties of Matter",
                Arrays.asList(
                    "Identify chemical structures, atoms, elements, and periodic trends.",
                    "Understand atomic structure: Protons and neutrons in the nucleus, surrounded by electrons.",
                    "Analyze chemical bonds: Ionic (transfer of electrons) and covalent (sharing of electrons).",
                    "Learn pH scale: Acids have a pH less than 7, bases have a pH greater than 7, and neutral is 7."
                ),
                Arrays.asList(
                    new ImportantQuestion("What is a covalent bond?", "A chemical bond formed when two atoms share one or more pairs of electrons."),
                    new ImportantQuestion("What is the pH of pure water?", "Pure water has a neutral pH of 7.")
                )
            );
        }

        // Zoology general check
        if (query.contains("zoology") || query.contains("mammal") || query.contains("reptile") ||
            query.contains("vertebrate") || query.contains("evolution") || query.contains("species") ||
            name.contains("zoology") || name.contains("zoo")) {
            
            return new DoubtResult(
                "Zoology",
                "Zoology & Animal Biology",
                Arrays.asList(
                    "Study animal kingdom classifications, behaviors, and evolutionary lineages.",
                    "Analyze vertebrates (animals with backbones) and invertebrates.",
                    "Understand mammal characteristics: Warm-blooded, hair/fur, and mammary glands.",
                    "Study adaptation: How animal species develop traits to survive in their environment."
                ),
                Arrays.asList(
                    new ImportantQuestion("What defines a vertebrate?", "An animal belonging to the subphylum Vertebrata, characterized by having a backbone or spinal column."),
                    new ImportantQuestion("Explain the term adaptation in zoology.", "An evolutionary process where an animal becomes better suited to its habitat, improving its survival rates.")
                )
            );
        }

        // Geography general check
        if (query.contains("geography") || query.contains("map") || query.contains("earth") ||
            query.contains("capital") || query.contains("country") || query.contains("globe") ||
            query.contains("ocean") || query.contains("continent") || query.contains("river") ||
            name.contains("geography") || name.contains("geo")) {
            
            return new DoubtResult(
                "Geography",
                "Geography & Earth Sciences",
                Arrays.asList(
                    "Identify geographical maps, coordinates, landforms, and atmospheres.",
                    "Study the Earth's structure: Crust, mantle, outer core, and inner core.",
                    "Analyze the seven continents: Asia, Africa, North America, South America, Antarctica, Europe, and Australia.",
                    "Understand geographic zones: Equator, tropics, and polar regions."
                ),
                Arrays.asList(
                    new ImportantQuestion("What are the layers of the Earth?", "The Earth is structured into the crust, mantle, outer core, and inner core."),
                    new ImportantQuestion("Name the seven continents of the world.", "Asia, Africa, North America, South America, Antarctica, Europe, and Australia.")
                )
            );
        }

        // History general check
        if (query.contains("history") || query.contains("war") || query.contains("independence") ||
            query.contains("freedom") || query.contains("gandhi") || query.contains("revolution") ||
            query.contains("ancient") || query.contains("empire") ||
            name.contains("history") || name.contains("hist")) {
            
            return new DoubtResult(
                "History",
                "History & World Civilizations",
                Arrays.asList(
                    "Analyze historical sources, timelines, events, and cultural impacts.",
                    "Study ancient civilizations: Mesopotamia, Ancient Egypt, Indus Valley, and Ancient Greece.",
                    "Understand key political revolutions and independence movements globally.",
                    "Evaluate the social, economic, and political causes of major world conflicts."
                ),
                Arrays.asList(
                    new ImportantQuestion("Who was Mahatma Gandhi in Indian history?", "A leader of the Indian independence movement against British rule, famous for his philosophy of nonviolent resistance."),
                    new ImportantQuestion("What is considered the cradle of civilization?", "Mesopotamia, located in the Tigris–Euphrates river system, where early urban societies first developed.")
                )
            );
        }

        // 3. Dynamic Fallback
        String displayQuery = !query.isEmpty() ? query : (!name.isEmpty() ? name : "your study topic");
        String cleanTitle = displayQuery.isEmpty() ? "" : (displayQuery.substring(0, 1).toUpperCase() + displayQuery.substring(1));
        return new DoubtResult(
            "General",
            "Study Guide: " + cleanTitle,
            Arrays.asList(
                "The query or document details \"" + displayQuery + "\", which forms an active learning topic.",
                "To master this topic, we analyze the core definitions, functions, and key features of " + displayQuery + ".",
                "Applying \"" + displayQuery + "\" in regular exercises builds vocabulary, logical reasoning, and cognitive awareness.",
                "Track your study topics daily using the topics drawer checklist and discuss with peers in your chat rooms."
            ),
            Arrays.asList(
                new ImportantQuestion("What is the core definition of \"" + displayQuery + "\"?", "It is an academic term or homework topic that fits into our school subjects, helping us build learning fluency."),
                new ImportantQuestion("How can I study \"" + displayQuery + "\" more effectively?", "Read relevant textbooks, add it to your Topics Today checklist in the sidebar drawer, and launch a voice call with your classmates.")
            )
        );
    }
}
