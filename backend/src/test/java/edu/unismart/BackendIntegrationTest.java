package edu.unismart;

import edu.unismart.config.AppBootstrapListener;
import edu.unismart.config.JpaUtil;
import edu.unismart.exception.BadRequestException;
import edu.unismart.exception.ConflictException;
import edu.unismart.exception.UnauthorizedException;
import edu.unismart.model.enums.RequestStatus;
import edu.unismart.model.enums.RequestType;
import edu.unismart.security.JwtService;
import edu.unismart.service.*;
import edu.unismart.soap.AcademicServiceException;
import edu.unismart.soap.AcademicSoapService;
import edu.unismart.soap.AcademicSoapServiceImpl;
import edu.unismart.xml.XmlProcessingService;
import jakarta.xml.ws.Endpoint;
import jakarta.xml.ws.Service;
import org.junit.jupiter.api.*;

import javax.xml.namespace.QName;
import java.net.URL;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class BackendIntegrationTest {

    @BeforeAll
    static void setupDatabase() {
        JpaUtil.initWithProperties(Map.of(
                "jakarta.persistence.jdbc.driver", "org.h2.Driver",
                "jakarta.persistence.jdbc.url", "jdbc:h2:mem:unismart_test;MODE=MySQL;DB_CLOSE_DELAY=-1",
                "jakarta.persistence.jdbc.user", "sa",
                "jakarta.persistence.jdbc.password", "",
                "hibernate.dialect", "org.hibernate.dialect.H2Dialect",
                "hibernate.hbm2ddl.auto", "create-drop"
        ));
        AppBootstrapListener.seedIfEmpty();
    }

    @AfterAll
    static void tearDown() {
        JpaUtil.shutdown();
    }

    @Test
    @Order(1)
    void testAuthenticationAndJwtRbac() {
        AuthService auth = new AuthService();
        Map<String, Object> login = auth.login("admin@unismart.edu", "UniSmart2026!", false);
        assertNotNull(login.get("token"));
        assertEquals("ADMIN", login.get("primaryRole"));

        var principal = new JwtService().parseToken(login.get("token").toString());
        assertNotNull(principal);
        assertEquals("admin@unismart.edu", principal.getEmail());

        assertThrows(UnauthorizedException.class,
                () -> auth.login("admin@unismart.edu", "WrongPassword", false));
    }

    @Test
    @Order(2)
    void testSmartAdvisorRulesAndDashboard() {
        SmartAdvisorService advisor = new SmartAdvisorService();
        Map<String, Object> stats = advisor.getDashboardStats();
        assertTrue((Integer) stats.get("studentsRequiringSupport") >= 1);
        assertTrue((Integer) stats.get("totalActiveAlerts") >= 1);
        assertEquals(2L, advisor.getStudentRecommendations(2L).stream()
                .filter(alert -> !Boolean.TRUE.equals(alert.getResolved()))
                .count());
    }

    @Test
    @Order(3)
    void testTutoringWorkflowAndRating() {
        AuthService auth = new AuthService();
        Long requesterUserId = Long.valueOf(auth.login("omar.tazi@unismart.edu", "UniSmart2026!", false).get("userId").toString());
        Long tutorUserId = Long.valueOf(auth.login("lina.alami@unismart.edu", "UniSmart2026!", false).get("userId").toString());
        Long tutorStudentId = Long.valueOf(auth.login("lina.alami@unismart.edu", "UniSmart2026!", false).get("studentId").toString());

        TutoringService tutoring = new TutoringService();
        var req = tutoring.createRequest(requesterUserId, tutorStudentId, 1L, "Besoin d'aide sur SOAP", null);
        assertNotNull(req.getId());

        tutoring.respondToRequest(req.getId(), tutorUserId, true, LocalDateTime.now().plusDays(3), "Salle B2");
        var sessions = tutoring.listSessions(tutorStudentId);
        assertFalse(sessions.isEmpty());

        var evaluated = tutoring.evaluateSession(sessions.get(0).getId(), requesterUserId, 5, "Explication très claire");
        assertEquals(5, evaluated.getRating());
    }

    @Test
    @Order(4)
    void testAdministrativeRequestWorkflow() {
        AuthService auth = new AuthService();
        Long studentUserId = Long.valueOf(auth.login("omar.tazi@unismart.edu", "UniSmart2026!", false).get("userId").toString());
        Long staffUserId = Long.valueOf(auth.login("staff@unismart.edu", "UniSmart2026!", false).get("userId").toString());

        AdministrativeRequestService reqService = new AdministrativeRequestService();
        var created = reqService.submitRequest(studentUserId, RequestType.ATTENDANCE_CERTIFICATE, "Attestation pour stage");
        assertEquals(RequestStatus.PENDING, created.getStatus());

        assertThrows(BadRequestException.class,
                () -> reqService.processRequest(created.getId(), staffUserId, RequestStatus.REJECTED, ""));

        var approved = reqService.processRequest(created.getId(), staffUserId, RequestStatus.APPROVED, "Validé");
        assertEquals(RequestStatus.APPROVED, approved.getStatus());
    }

    @Test
    @Order(5)
    void testAppointmentAndRoomReservationConflictPrevention() {
        AuthService auth = new AuthService();
        Long studentUserId = Long.valueOf(auth.login("lina.alami@unismart.edu", "UniSmart2026!", false).get("userId").toString());
        Long staffUserId = Long.valueOf(auth.login("prof.mansouri@unismart.edu", "UniSmart2026!", false).get("userId").toString());

        AppointmentService apptService = new AppointmentService();
        LocalDateTime s = LocalDateTime.now().plusDays(5).withHour(14).withMinute(0).withSecond(0).withNano(0);
        LocalDateTime e = s.plusMinutes(30);
        apptService.bookAppointment(studentUserId, staffUserId, s, e, "Revue projet SOA", null);

        assertThrows(ConflictException.class,
                () -> apptService.bookAppointment(studentUserId, staffUserId, s.plusMinutes(15), e.plusMinutes(15), "Conflit", null));

        RoomReservationService roomService = new RoomReservationService();
        LocalDateTime rs = LocalDateTime.now().plusDays(6).withHour(10).withMinute(0).withSecond(0).withNano(0);
        LocalDateTime re = rs.plusHours(2);
        roomService.reserveRoom(2L, staffUserId, 1L, rs, re, "TP SOA");

        assertThrows(ConflictException.class,
                () -> roomService.reserveRoom(2L, staffUserId, 1L, rs.plusMinutes(30), re.plusMinutes(30), "Double réservation"));
    }

    @Test
    @Order(6)
    void testSoapAcademicServiceAndLiveWsdlProxy() throws Exception {
        AcademicSoapServiceImpl soapImpl = new AcademicSoapServiceImpl();
        var studentDto = soapImpl.getStudentById(1L);
        assertEquals("ETU-2025-101", studentDto.getStudentNumber());

        var transcript = soapImpl.getStudentTranscript(1L, "2025-2026");
        assertTrue(transcript.getOverallAverage() > 15.0);

        var cert = soapImpl.generateCertificate(1L, "ENROLLMENT_CERTIFICATE");
        assertTrue(cert.getCertificateNumber().startsWith("CERT-"));

        assertThrows(AcademicServiceException.class, () -> soapImpl.getStudentById(99999L));

        Endpoint ep = Endpoint.publish("http://localhost:18085/ws/academic", soapImpl);
        try {
            URL wsdl = new URL("http://localhost:18085/ws/academic?wsdl");
            QName qname = new QName("http://soap.unismart.edu/", "AcademicService");
            Service service = Service.create(wsdl, qname);
            AcademicSoapService proxy = service.getPort(AcademicSoapService.class);
            assertEquals("ETU-2025-102", proxy.getStudentById(2L).getStudentNumber());
        } finally {
            ep.stop();
        }
    }

    @Test
    @Order(7)
    @SuppressWarnings("unchecked")
    void testXmlXsdValidationAndXPathQueries() {
        XmlProcessingService xml = new XmlProcessingService();
        Map<String, Object> validation = xml.validateAllBundledDocuments();
        assertEquals(4, validation.size());
        validation.values().forEach(v -> assertEquals(true, ((Map<String, Object>) v).get("valid")));

        Map<String, Object> invalid = xml.validateXmlContent("student.xsd", "<students><invalid/></students>");
        assertEquals(false, invalid.get("valid"));

        Map<String, Object> xpath = xml.runAcademicDemoQueries();
        assertEquals(List.of("Lina Alami", "Omar Tazi"), xpath.get("studentsInClass_GL_L3"));
        assertEquals(List.of("Omar Tazi"), xpath.get("studentsWithAverageBelow10"));
        assertEquals(List.of("REQ-2026-0002"), xpath.get("pendingAdministrativeRequests"));
    }

    @Test
    @Order(8)
    void testAdvisorDashboardSeparatesTotalAndActiveAlerts() {
        SmartAdvisorService advisor = new SmartAdvisorService();
        var alerts = advisor.getStudentRecommendations(2L);
        var activeAlert = alerts.stream()
                .filter(alert -> !Boolean.TRUE.equals(alert.getResolved()))
                .findFirst()
                .orElseThrow();

        advisor.resolveAlert(activeAlert.getId());

        Map<String, Object> stats = advisor.getDashboardStats();
        assertEquals(alerts.size(), stats.get("totalAlerts"));
        assertEquals(alerts.size() - 1, stats.get("totalActiveAlerts"));
    }

    @Test
    @Order(9)
    void testTeacherListAndStudentEnrollment() {
        AcademicManagementService academic = new AcademicManagementService();

        var teachers = academic.listTeachers();
        assertEquals(4, teachers.size());
        assertEquals(List.of("Abdelhedi", "Bennani", "Mansouri", "Trabelsi"),
                teachers.stream().map(t -> t.getUser().getLastName()).toList());
        Map<String, String> teacherCourses = teachers.stream().collect(java.util.stream.Collectors.toMap(
                t -> t.getUser().getFirstName(),
                t -> t.getCourses().stream().map(course -> course.getCode()).sorted()
                        .collect(java.util.stream.Collectors.joining(","))));
        assertEquals(Map.of(
                "Youssef", "SOA-301",
                "Nadia", "BDD-303",
                "Ali", "SEC-304",
                "Hela", "JAVA-302"), teacherCourses);

        var malak = academic.searchStudents("malak", null, null, null).stream()
                .filter(student -> "malak@gmail.com".equals(student.getUser().getEmail()))
                .findFirst()
                .orElseThrow();
        assertEquals(4, academic.listEnrollments(malak.getId()).size());
        assertEquals(List.of(12.0, 12.0, 12.0, 12.0),
                academic.listGrades(malak.getId()).stream().map(grade -> grade.getScore()).sorted().toList());

        assertThrows(ConflictException.class,
                () -> academic.enrollStudent(2L, 1L, "2025-2026"));

        var enrollment = academic.enrollStudent(3L, 3L, "2025-2026");
        assertNotNull(enrollment.getId());
        assertEquals(3L, enrollment.getStudent().getId());
        assertEquals(3L, enrollment.getCourse().getId());
    }
}
