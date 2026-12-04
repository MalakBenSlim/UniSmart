package edu.unismart.service;

import edu.unismart.model.*;
import edu.unismart.model.enums.AcademicStatus;
import edu.unismart.model.enums.NotificationType;
import edu.unismart.model.enums.RiskLevel;
import edu.unismart.repository.AcademicRepository;
import edu.unismart.repository.OperationsRepository;
import edu.unismart.repository.StudentRepository;
import edu.unismart.repository.TeacherRepository;
import java.util.*;

/**
 * Moteur de règles métier explicable du module Smart Academic Advisor.
 * Identifie les étudiants en difficulté à partir de règles transparentes sur les notes,
 * absences, tendances et matières non validées.
 */
public class SmartAdvisorService {

    private final StudentRepository studentRepo = new StudentRepository();
    private final AcademicRepository academicRepo = new AcademicRepository();
    private final TeacherRepository teacherRepo = new TeacherRepository();
    private final OperationsRepository opsRepo = new OperationsRepository();
    private final NotificationService notificationService = new NotificationService();

    /**
     * Réévalue l'ensemble des règles pour un étudiant et génère les alertes et recommandations.
     */
    public List<AcademicAlert> evaluateStudent(Long studentId, boolean sendNotifications) {
        Student student = studentRepo.findById(studentId).orElse(null);
        if (student == null) {
            return List.of();
        }

        opsRepo.clearUnresolvedAlertsForStudent(studentId);
        List<Enrollment> enrollments = academicRepo.findEnrollmentsByStudent(studentId);
        List<AcademicAlert> createdAlerts = new ArrayList<>();

        int failedCourses = 0;
        double weightedSum = 0.0;
        double coeffSum = 0.0;
        RiskLevel highestRisk = RiskLevel.LOW;

        for (Enrollment enrollment : enrollments) {
            Course course = enrollment.getCourse();
            List<Grade> grades = academicRepo.findGradesByEnrollment(enrollment.getId());
            List<Absence> absences = academicRepo.findAbsencesByStudentAndCourse(studentId, course.getId());

            long unjustifiedCount = absences.stream().filter(a -> !Boolean.TRUE.equals(a.getJustified())).count();
            Double courseAvg = computeWeightedAverage(grades);

            if (courseAvg != null) {
                weightedSum += courseAvg * course.getCoefficient();
                coeffSum += course.getCoefficient();
                if (courseAvg < 10.0) {
                    failedCourses++;
                }
            }

            // Règle 1 : Risque combiné (Moyenne < 10 ET >= 3 absences non justifiées)
            if (courseAvg != null && courseAvg < 10.0 && unjustifiedCount >= 3) {
                AcademicAlert alert = buildAlert(
                        student, course, RiskLevel.CRITICAL, "RULE_COMBINED_RISK",
                        String.format(Locale.US, "Moyenne faible (%.2f/20) et %d absences non justifiées en %s.",
                                courseAvg, unjustifiedCount, course.getTitle()),
                        String.format("Prendre rendez-vous avec l'enseignant de %s et réserver une séance de tutorat.", course.getCode())
                );
                createdAlerts.add(opsRepo.saveAlert(alert));
                highestRisk = maxRisk(highestRisk, RiskLevel.CRITICAL);
                if (sendNotifications) {
                    notifyConcernedActors(student, course, alert);
                }
                continue;
            }

            // Règle 2 : Moyenne faible dans une matière
            if (courseAvg != null && courseAvg < 10.0) {
                RiskLevel level = courseAvg < 8.0 ? RiskLevel.HIGH : RiskLevel.MEDIUM;
                AcademicAlert alert = buildAlert(
                        student, course, level, "RULE_LOW_COURSE_AVG",
                        String.format(Locale.US, "Moyenne insuffisante (%.2f/20) en %s.", courseAvg, course.getTitle()),
                        String.format("Consulter un tuteur étudiant certifié pour la matière %s.", course.getCode())
                );
                createdAlerts.add(opsRepo.saveAlert(alert));
                highestRisk = maxRisk(highestRisk, level);
                if (sendNotifications) {
                    notifyConcernedActors(student, course, alert);
                }
            }

            // Règle 3 : Absences répétées
            if (unjustifiedCount >= 3) {
                RiskLevel level = unjustifiedCount >= 5 ? RiskLevel.HIGH : RiskLevel.MEDIUM;
                AcademicAlert alert = buildAlert(
                        student, course, level, "RULE_HIGH_ABSENCE",
                        String.format("%d absences non justifiées enregistrées en %s.", unjustifiedCount, course.getTitle()),
                        "Régulariser les justificatifs d'absence et rattraper les séances manquées."
                );
                createdAlerts.add(opsRepo.saveAlert(alert));
                highestRisk = maxRisk(highestRisk, level);
                if (sendNotifications) {
                    notifyConcernedActors(student, course, alert);
                }
            }

            // Règle 4 : Baisse significative des résultats (>= 2 points entre les deux dernières notes)
            if (grades.size() >= 2) {
                double prev = grades.get(grades.size() - 2).getScore();
                double last = grades.get(grades.size() - 1).getScore();
                if ((prev - last) >= 2.0) {
                    AcademicAlert alert = buildAlert(
                            student, course, RiskLevel.MEDIUM, "RULE_NEGATIVE_TREND",
                            String.format(Locale.US, "Baisse de %.2f points entre les deux dernières évaluations en %s (%.2f -> %.2f).",
                                    (prev - last), course.getTitle(), prev, last),
                            "Revoir la méthodologie d'examen et solliciter un point d'accompagnement."
                    );
                    createdAlerts.add(opsRepo.saveAlert(alert));
                    highestRisk = maxRisk(highestRisk, RiskLevel.MEDIUM);
                }
            }
        }

        // Règle 5 : Plusieurs matières non validées simultanément
        boolean hasCombinedRisk = createdAlerts.stream()
                .anyMatch(alert -> "RULE_COMBINED_RISK".equals(alert.getRuleCode()));
        if (failedCourses >= 2 && !hasCombinedRisk) {
            AcademicAlert multi = buildAlert(
                    student, null, RiskLevel.CRITICAL, "RULE_MULTI_FAIL",
                    String.format("%d matières actuellement sous la moyenne de validation (10/20).", failedCourses),
                    "Bilan pédagogique global recommandé avec le responsable de filière et plan de tutorat hebdomadaire."
            );
            createdAlerts.add(opsRepo.saveAlert(multi));
            highestRisk = RiskLevel.CRITICAL;
        }

        // Mise à jour du statut académique de l'étudiant
        double gpa = coeffSum > 0 ? weightedSum / coeffSum : 0.0;
        if (highestRisk == RiskLevel.CRITICAL) {
            student.setAcademicStatus(AcademicStatus.PROBATION);
        } else if (highestRisk == RiskLevel.HIGH || highestRisk == RiskLevel.MEDIUM) {
            student.setAcademicStatus(AcademicStatus.AT_RISK);
        } else if (gpa >= 15.0 && coeffSum > 0) {
            student.setAcademicStatus(AcademicStatus.EXCELLENT);
        } else {
            student.setAcademicStatus(AcademicStatus.REGULAR);
        }
        studentRepo.update(student);

        return createdAlerts;
    }

    public Double computeWeightedAverage(List<Grade> grades) {
        if (grades == null || grades.isEmpty()) {
            return null;
        }
        double sum = 0.0;
        double totalWeight = 0.0;
        for (Grade g : grades) {
            double w = g.getWeight() != null && g.getWeight() > 0 ? g.getWeight() : 1.0;
            sum += g.getScore() * w;
            totalWeight += w;
        }
        return totalWeight > 0 ? Math.round((sum / totalWeight) * 100.0) / 100.0 : null;
    }

    public Map<String, Object> getDashboardStats() {
        List<AcademicAlert> allAlerts = opsRepo.findAllAlerts();
        List<AcademicAlert> activeAlerts = allAlerts.stream()
                .filter(a -> !Boolean.TRUE.equals(a.getResolved()))
                .toList();

        Set<Long> studentsAtRisk = new HashSet<>();
        Map<String, Integer> riskDistribution = new LinkedHashMap<>();
        riskDistribution.put("CRITICAL", 0);
        riskDistribution.put("HIGH", 0);
        riskDistribution.put("MEDIUM", 0);
        riskDistribution.put("LOW", 0);

        Map<String, Integer> difficultCoursesMap = new LinkedHashMap<>();

        for (AcademicAlert alert : activeAlerts) {
            studentsAtRisk.add(alert.getStudent().getId());
            riskDistribution.merge(alert.getRiskLevel().name(), 1, Integer::sum);
            if (alert.getCourse() != null) {
                String label = alert.getCourse().getCode() + " - " + alert.getCourse().getTitle();
                difficultCoursesMap.merge(label, 1, Integer::sum);
            }
        }

        List<Map<String, Object>> difficultCourses = difficultCoursesMap.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .map(e -> Map.<String, Object>of("course", e.getKey(), "alertCount", e.getValue()))
                .toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("studentsRequiringSupport", studentsAtRisk.size());
        result.put("totalAlerts", allAlerts.size());
        result.put("totalActiveAlerts", activeAlerts.size());
        result.put("riskDistribution", riskDistribution);
        result.put("difficultCourses", difficultCourses);
        result.put("alerts", activeAlerts);
        return result;
    }

    public List<AcademicAlert> getStudentRecommendations(Long studentId) {
        return opsRepo.findAlertsByStudent(studentId);
    }

    public AcademicAlert resolveAlert(Long alertId) {
        AcademicAlert alert = opsRepo.findAlertById(alertId)
                .orElseThrow(() -> new edu.unismart.exception.ResourceNotFoundException("Alerte introuvable : " + alertId));
        alert.setResolved(Boolean.TRUE);
        return opsRepo.saveAlert(alert);
    }

    private AcademicAlert buildAlert(Student student, Course course, RiskLevel level,
                                     String ruleCode, String reason, String recommendation) {
        AcademicAlert a = new AcademicAlert();
        a.setStudent(student);
        a.setCourse(course);
        a.setRiskLevel(level);
        a.setRuleCode(ruleCode);
        a.setReason(reason);
        a.setRecommendation(recommendation);
        a.setResolved(Boolean.FALSE);
        return a;
    }

    private void notifyConcernedActors(Student student, Course course, AcademicAlert alert) {
        notificationService.notifyUser(
                student.getUser().getId(),
                "Smart Advisor (" + alert.getRiskLevel() + ")",
                alert.getReason() + " Conseil : " + alert.getRecommendation(),
                NotificationType.ALERT
        );
        if (course != null) {
            List<Teacher> teachers = teacherRepo.findByCourseId(course.getId());
            for (Teacher t : teachers) {
                notificationService.notifyUser(
                        t.getUser().getId(),
                        "Alerte étudiant : " + student.getUser().getFullName(),
                        alert.getReason(),
                        NotificationType.ALERT
                );
            }
        }
    }

    private RiskLevel maxRisk(RiskLevel current, RiskLevel candidate) {
        return candidate.ordinal() > current.ordinal() ? candidate : current;
    }
}
