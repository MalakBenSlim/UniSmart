package edu.unismart.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import edu.unismart.config.JpaUtil;
import edu.unismart.exception.BadRequestException;
import edu.unismart.exception.ResourceNotFoundException;
import edu.unismart.model.*;
import java.util.*;

public class ExamGeneratorService {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    public List<ExamQuiz> listQuizzes(boolean publishedOnly) {
        return JpaUtil.executeReadOnly(em -> {
            String jpql = publishedOnly
                    ? "SELECT q FROM ExamQuiz q WHERE q.published = true ORDER BY q.createdAt DESC"
                    : "SELECT q FROM ExamQuiz q ORDER BY q.createdAt DESC";
            return em.createQuery(jpql, ExamQuiz.class).getResultList();
        });
    }

    public ExamQuiz getQuiz(Long id) {
        ExamQuiz quiz = JpaUtil.executeReadOnly(em -> em.find(ExamQuiz.class, id));
        if (quiz == null) {
            throw new ResourceNotFoundException("Quiz introuvable (id=" + id + ")");
        }
        return quiz;
    }

    @SuppressWarnings("unchecked")
    public ExamQuiz createOrUpdateQuiz(Long quizId, Map<String, Object> body, Long teacherUserId) {
        if (body == null || body.get("title") == null || body.get("title").toString().isBlank()) {
            throw new BadRequestException("Le titre du quiz est obligatoire.");
        }

        return JpaUtil.executeInTransaction(em -> {
            ExamQuiz quiz = quizId != null ? em.find(ExamQuiz.class, quizId) : new ExamQuiz();
            if (quiz == null) {
                throw new ResourceNotFoundException("Quiz introuvable (id=" + quizId + ")");
            }

            User teacher = em.find(User.class, teacherUserId);
            if (teacher == null) {
                throw new ResourceNotFoundException("Enseignant introuvable.");
            }
            if (quiz.getTeacherUser() == null) {
                quiz.setTeacherUser(teacher);
            }

            quiz.setTitle(body.get("title").toString().trim());
            quiz.setDescription(body.get("description") != null ? body.get("description").toString() : "");
            quiz.setSourceFilename(body.get("sourceFilename") != null ? body.get("sourceFilename").toString() : null);

            if (body.get("durationMinutes") != null) {
                quiz.setDurationMinutes(Integer.parseInt(body.get("durationMinutes").toString()));
            }
            if (body.get("published") != null) {
                quiz.setPublished(Boolean.parseBoolean(body.get("published").toString()));
            }
            if (body.get("courseId") != null && !body.get("courseId").toString().isBlank()) {
                Course course = em.find(Course.class, Long.valueOf(body.get("courseId").toString()));
                quiz.setCourse(course);
            }

            if (quiz.getId() == null) {
                em.persist(quiz);
            }

            if (body.get("questions") instanceof List<?> rawQuestions) {
                quiz.getQuestions().clear();
                int idx = 0;
                for (Object item : rawQuestions) {
                    if (!(item instanceof Map<?, ?> qMap)) continue;
                    ExamQuestion q = new ExamQuestion();
                    q.setQuiz(quiz);
                    q.setQuestionType(str(qMap, "questionType", "MCQ"));
                    q.setPrompt(str(qMap, "prompt", "Question"));
                    q.setCorrectAnswer(str(qMap, "correctAnswer", ""));
                    q.setExplanation(str(qMap, "explanation", ""));
                    q.setConceptTag(str(qMap, "conceptTag", "Général"));
                    q.setPoints(qMap.get("points") != null ? Integer.parseInt(qMap.get("points").toString()) : 2);
                    q.setOrderIndex(idx++);
                    try {
                        Object opts = qMap.get("options");
                        if (opts != null) {
                            q.setOptionsJson(MAPPER.writeValueAsString(opts));
                        } else if (qMap.get("optionsJson") != null) {
                            q.setOptionsJson(qMap.get("optionsJson").toString());
                        }
                    } catch (Exception ignored) {
                        q.setOptionsJson("[]");
                    }
                    quiz.getQuestions().add(q);
                }
            }

            return em.merge(quiz);
        });
    }

    public ExamQuiz setPublished(Long quizId, boolean published) {
        return JpaUtil.executeInTransaction(em -> {
            ExamQuiz quiz = em.find(ExamQuiz.class, quizId);
            if (quiz == null) {
                throw new ResourceNotFoundException("Quiz introuvable (id=" + quizId + ")");
            }
            quiz.setPublished(published);
            return em.merge(quiz);
        });
    }

    public void deleteQuiz(Long quizId) {
        JpaUtil.executeInTransaction(em -> {
            ExamQuiz quiz = em.find(ExamQuiz.class, quizId);
            if (quiz == null) {
                throw new ResourceNotFoundException("Quiz introuvable (id=" + quizId + ")");
            }
            em.remove(quiz);
            return null;
        });
    }

    public Map<String, Object> submitQuiz(Long quizId, Long studentId, Map<String, Object> answers) {
        ExamQuiz quiz = getQuiz(quizId);
        if (studentId == null) {
            throw new BadRequestException("Identifiant étudiant requis.");
        }

        double totalScore = 0;
        double maxScore = 0;
        List<Map<String, Object>> corrections = new ArrayList<>();
        Set<String> weakConcepts = new LinkedHashSet<>();

        for (ExamQuestion q : quiz.getQuestions()) {
            int pts = q.getPoints() != null ? q.getPoints() : 2;
            maxScore += pts;
            String given = answers != null && answers.get(String.valueOf(q.getId())) != null
                    ? answers.get(String.valueOf(q.getId())).toString().trim()
                    : "";
            String expected = q.getCorrectAnswer() != null ? q.getCorrectAnswer().trim() : "";

            boolean isCorrect;
            if ("SHORT_ANSWER".equals(q.getQuestionType()) || "EXERCISE".equals(q.getQuestionType())) {
                isCorrect = evaluateTextAnswer(given, expected);
            } else {
                isCorrect = !given.isEmpty() && given.equalsIgnoreCase(expected);
            }

            if (isCorrect) {
                totalScore += pts;
            } else if (q.getConceptTag() != null && !q.getConceptTag().isBlank()) {
                weakConcepts.add(q.getConceptTag());
            }

            Map<String, Object> corr = new LinkedHashMap<>();
            corr.put("questionId", q.getId());
            corr.put("questionType", q.getQuestionType());
            corr.put("prompt", q.getPrompt());
            corr.put("givenAnswer", given);
            corr.put("correctAnswer", expected);
            corr.put("correct", isCorrect);
            corr.put("pointsEarned", isCorrect ? pts : 0);
            corr.put("maxPoints", pts);
            corr.put("explanation", q.getExplanation());
            corr.put("conceptTag", q.getConceptTag());
            corrections.add(corr);
        }

        double normalized20 = maxScore > 0 ? Math.round((totalScore / maxScore) * 2000.0) / 100.0 : 0.0;
        List<String> recommendations = new ArrayList<>();
        if (weakConcepts.isEmpty()) {
            recommendations.add("Excellente maîtrise du cours ! Passez aux exercices avancés ou proposez votre aide en tutorat.");
        } else {
            for (String concept : weakConcepts) {
                recommendations.add("Revoir le chapitre / concept : " + concept + " et refaire les exercices associés.");
            }
            if (normalized20 < 10.0) {
                recommendations.add("Score inférieur à la moyenne : planifiez une séance de tutorat ou un rendez-vous avec votre enseignant.");
            }
        }

        final double finalScore = totalScore;
        final double finalMax = maxScore;
        JpaUtil.executeInTransaction(em -> {
            Student student = em.find(Student.class, studentId);
            if (student != null) {
                QuizSubmission sub = new QuizSubmission();
                sub.setQuiz(em.find(ExamQuiz.class, quizId));
                sub.setStudent(student);
                sub.setScore(finalScore);
                sub.setMaxScore(finalMax);
                try {
                    sub.setAnswersJson(MAPPER.writeValueAsString(answers));
                    sub.setRecommendationsJson(MAPPER.writeValueAsString(recommendations));
                } catch (Exception ignored) {}
                em.persist(sub);
            }
            return null;
        });

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("quizId", quiz.getId());
        result.put("quizTitle", quiz.getTitle());
        result.put("score", totalScore);
        result.put("maxScore", maxScore);
        result.put("scoreOn20", normalized20);
        result.put("corrections", corrections);
        result.put("recommendations", recommendations);
        return result;
    }

    public List<QuizSubmission> listStudentSubmissions(Long studentId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT s FROM QuizSubmission s WHERE s.student.id = :sid ORDER BY s.submittedAt DESC", QuizSubmission.class)
                        .setParameter("sid", studentId)
                        .getResultList()
        );
    }

    private boolean evaluateTextAnswer(String given, String expected) {
        if (given.isBlank() || expected.isBlank()) return false;
        String g = given.toLowerCase(Locale.FRENCH);
        String[] tokens = expected.toLowerCase(Locale.FRENCH).split("[^\\p{L}\\p{N}]+");
        long significant = Arrays.stream(tokens).filter(t -> t.length() >= 4).count();
        if (significant == 0) return g.contains(expected.toLowerCase(Locale.FRENCH));
        long hits = Arrays.stream(tokens).filter(t -> t.length() >= 4 && g.contains(t)).count();
        return hits >= Math.max(1, (long) Math.ceil(significant * 0.4));
    }

    private String str(Map<?, ?> map, String key, String def) {
        Object val = map.get(key);
        return val != null ? val.toString() : def;
    }
}
