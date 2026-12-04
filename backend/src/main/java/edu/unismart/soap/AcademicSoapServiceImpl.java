package edu.unismart.soap;

import edu.unismart.model.*;
import edu.unismart.repository.AcademicRepository;
import edu.unismart.repository.OperationsRepository;
import edu.unismart.repository.StudentRepository;
import edu.unismart.service.SmartAdvisorService;
import edu.unismart.soap.dto.*;
import jakarta.jws.WebService;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@WebService(
        endpointInterface = "edu.unismart.soap.AcademicSoapService",
        serviceName = "AcademicService",
        portName = "AcademicServicePort",
        targetNamespace = "http://soap.unismart.edu/"
)
public class AcademicSoapServiceImpl implements AcademicSoapService {

    private final StudentRepository studentRepo = new StudentRepository();
    private final AcademicRepository academicRepo = new AcademicRepository();
    private final OperationsRepository opsRepo = new OperationsRepository();
    private final SmartAdvisorService advisorService = new SmartAdvisorService();

    @Override
    public StudentSoapDTO getStudentById(Long studentId) throws AcademicServiceException {
        Student s = findStudentOrFault(studentId);
        StudentSoapDTO dto = new StudentSoapDTO();
        dto.setId(s.getId());
        dto.setStudentNumber(s.getStudentNumber());
        dto.setFullName(s.getUser().getFullName());
        dto.setEmail(s.getUser().getEmail());
        dto.setClassName(s.getSchoolClass().getName());
        dto.setAcademicLevel(s.getSchoolClass().getAcademicLevel());
        dto.setDepartmentName(s.getSchoolClass().getDepartment().getName());
        dto.setAcademicStatus(s.getAcademicStatus().name());
        return dto;
    }

    @Override
    public TranscriptSoapDTO getStudentTranscript(Long studentId, String academicYear) throws AcademicServiceException {
        Student s = findStudentOrFault(studentId);
        List<Enrollment> enrollments = academicRepo.findEnrollmentsByStudent(studentId);
        if (academicYear != null && !academicYear.isBlank()) {
            enrollments = enrollments.stream()
                    .filter(e -> academicYear.equalsIgnoreCase(e.getAcademicYear()))
                    .toList();
        }
        if (enrollments.isEmpty()) {
            throw new AcademicServiceException("NO_ENROLLMENT_DATA",
                    "Aucune inscription trouvée pour l'étudiant ID=" + studentId);
        }

        TranscriptSoapDTO transcript = new TranscriptSoapDTO();
        transcript.setStudentNumber(s.getStudentNumber());
        transcript.setStudentName(s.getUser().getFullName());
        transcript.setAcademicYear(academicYear != null && !academicYear.isBlank()
                ? academicYear : s.getSchoolClass().getAcademicYear());
        transcript.setClassName(s.getSchoolClass().getName());

        double weightedSum = 0.0;
        double coeffSum = 0.0;
        int credits = 0;

        for (Enrollment e : enrollments) {
            List<Grade> grades = academicRepo.findGradesByEnrollment(e.getId());
            Double avg = advisorService.computeWeightedAverage(grades);
            CourseGradeSoapDTO cg = new CourseGradeSoapDTO();
            cg.setCourseCode(e.getCourse().getCode());
            cg.setCourseTitle(e.getCourse().getTitle());
            cg.setCredits(e.getCourse().getCredits());
            cg.setCoefficient(e.getCourse().getCoefficient());
            cg.setAverage(avg != null ? avg : 0.0);
            cg.setValidated(avg != null && avg >= 10.0);
            transcript.getCourses().add(cg);

            if (avg != null) {
                weightedSum += avg * e.getCourse().getCoefficient();
                coeffSum += e.getCourse().getCoefficient();
                if (avg >= 10.0) {
                    credits += e.getCourse().getCredits();
                }
            }
        }

        double overall = coeffSum > 0 ? Math.round((weightedSum / coeffSum) * 100.0) / 100.0 : 0.0;
        transcript.setOverallAverage(overall);
        transcript.setValidatedCredits(credits);
        transcript.setMention(resolveMention(overall));
        return transcript;
    }

    @Override
    public AverageResultDTO calculateAverage(Long studentId) throws AcademicServiceException {
        Student s = findStudentOrFault(studentId);
        List<Enrollment> enrollments = academicRepo.findEnrollmentsByStudent(studentId);

        double weightedSum = 0.0;
        double coeffSum = 0.0;
        int evaluated = 0;
        int validatedCredits = 0;

        for (Enrollment e : enrollments) {
            Double avg = advisorService.computeWeightedAverage(academicRepo.findGradesByEnrollment(e.getId()));
            if (avg != null) {
                evaluated++;
                weightedSum += avg * e.getCourse().getCoefficient();
                coeffSum += e.getCourse().getCoefficient();
                if (avg >= 10.0) {
                    validatedCredits += e.getCourse().getCredits();
                }
            }
        }

        AverageResultDTO result = new AverageResultDTO();
        result.setStudentId(s.getId());
        result.setStudentNumber(s.getStudentNumber());
        result.setEvaluatedCourses(evaluated);
        result.setValidatedCredits(validatedCredits);
        result.setOverallAverage(coeffSum > 0 ? Math.round((weightedSum / coeffSum) * 100.0) / 100.0 : 0.0);
        return result;
    }

    @Override
    public AcademicStatusDTO getAcademicStatus(Long studentId) throws AcademicServiceException {
        Student s = findStudentOrFault(studentId);
        AverageResultDTO avgDto = calculateAverage(studentId);
        List<AcademicAlert> activeAlerts = opsRepo.findAlertsByStudent(studentId).stream()
                .filter(a -> !Boolean.TRUE.equals(a.getResolved()))
                .toList();

        AcademicStatusDTO status = new AcademicStatusDTO();
        status.setStudentId(s.getId());
        status.setStudentNumber(s.getStudentNumber());
        status.setStatus(s.getAcademicStatus().name());
        status.setOverallAverage(avgDto.getOverallAverage());
        status.setActiveAlertsCount(activeAlerts.size());
        status.setRecommendationSummary(activeAlerts.isEmpty()
                ? "Parcours régulier sans alerte active."
                : activeAlerts.get(0).getRecommendation());
        return status;
    }

    @Override
    public CertificateSoapDTO generateCertificate(Long studentId, String certificateType) throws AcademicServiceException {
        if (certificateType == null || certificateType.isBlank()) {
            throw new AcademicServiceException("INVALID_PARAMETER",
                    "Le type de certificat est obligatoire (ex: ENROLLMENT_CERTIFICATE, ATTENDANCE_CERTIFICATE).");
        }
        Student s = findStudentOrFault(studentId);

        CertificateSoapDTO cert = new CertificateSoapDTO();
        cert.setCertificateNumber("CERT-" + LocalDate.now().getYear() + "-"
                + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        cert.setCertificateType(certificateType.trim().toUpperCase());
        cert.setIssuedAt(LocalDate.now().toString());
        cert.setStudentNumber(s.getStudentNumber());
        cert.setStudentName(s.getUser().getFullName());
        cert.setClassName(s.getSchoolClass().getName());
        cert.setDepartmentName(s.getSchoolClass().getDepartment().getName());
        cert.setAcademicYear(s.getSchoolClass().getAcademicYear());
        cert.setOfficialText(String.format(
                "L'administration d'UniSmart atteste que l'étudiant(e) %s (N° %s) est régulièrement inscrit(e) en %s (%s) pour l'année universitaire %s. Document officiel [%s].",
                s.getUser().getFullName(),
                s.getStudentNumber(),
                s.getSchoolClass().getName(),
                s.getSchoolClass().getDepartment().getName(),
                s.getSchoolClass().getAcademicYear(),
                cert.getCertificateType()
        ));
        return cert;
    }

    private Student findStudentOrFault(Long studentId) throws AcademicServiceException {
        if (studentId == null || studentId <= 0) {
            throw new AcademicServiceException("INVALID_PARAMETER", "L'identifiant étudiant doit être positif.");
        }
        return studentRepo.findById(studentId)
                .orElseThrow(() -> new AcademicServiceException("STUDENT_NOT_FOUND",
                        "Aucun étudiant trouvé avec l'identifiant " + studentId));
    }

    private String resolveMention(double avg) {
        if (avg >= 16.0) return "Très Bien";
        if (avg >= 14.0) return "Bien";
        if (avg >= 12.0) return "Assez Bien";
        if (avg >= 10.0) return "Passable";
        return "Ajourné";
    }
}
