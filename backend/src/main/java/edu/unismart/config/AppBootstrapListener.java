package edu.unismart.config;

import edu.unismart.model.*;
import edu.unismart.model.enums.*;
import edu.unismart.security.PasswordHasher;
import edu.unismart.service.SmartAdvisorService;
import jakarta.persistence.EntityManager;
import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

/**
 * Initialise la fabrique JPA au démarrage de Tomcat 10 et injecte les données
 * de démonstration si la base est vide.
 */
public class AppBootstrapListener implements ServletContextListener {

    @Override
    public void contextInitialized(ServletContextEvent sce) {
        try {
            seedIfEmpty();
        } catch (Exception ex) {
            System.err.println("[UniSmart] Avertissement lors de l'initialisation JPA : " + ex.getMessage());
        }
    }

    @Override
    public void contextDestroyed(ServletContextEvent sce) {
        JpaUtil.shutdown();
    }

    public static void seedIfEmpty() {
        Long userCount = JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT COUNT(u) FROM User u", Long.class).getSingleResult()
        );
        if (userCount != null && userCount > 0) {
            return;
        }

        String demoHash = PasswordHasher.hash("UniSmart2026!");

        Long studentAtRiskId = JpaUtil.executeInTransaction((EntityManager em) -> {
            Role rAdmin = persistRole(em, RoleName.ADMIN, "Administrateur global");
            Role rTeacher = persistRole(em, RoleName.TEACHER, "Enseignant");
            Role rStudent = persistRole(em, RoleName.STUDENT, "Étudiant");
            Role rStaff = persistRole(em, RoleName.ADMIN_STAFF, "Responsable administratif");

            User uAdmin = createUser(em, "admin@unismart.edu", demoHash, "Karim", "Benali", "+212600000001", rAdmin);
            User uStaff = createUser(em, "staff@unismart.edu", demoHash, "Salma", "El Amrani", "+212600000002", rStaff);
            User uProf1 = createUser(em, "prof.mansouri@unismart.edu", demoHash, "Youssef", "Mansouri", "+212600000003", rTeacher);
            User uProf2 = createUser(em, "prof.bennani@unismart.edu", demoHash, "Nadia", "Bennani", "+212600000004", rTeacher);
            User uProf3 = createUser(em, "ali.abdelhedi@unismart.edu", demoHash, "Ali", "Abdelhedi", null, rTeacher);
            User uProf4 = createUser(em, "hela.trabelsi@unismart.edu", demoHash, "Hela", "Trabelsi", null, rTeacher);
            User uStu1 = createUser(em, "lina.alami@unismart.edu", demoHash, "Lina", "Alami", "+212600000005", rStudent);
            User uStu2 = createUser(em, "omar.tazi@unismart.edu", demoHash, "Omar", "Tazi", "+212600000006", rStudent);
            User uStu3 = createUser(em, "sara.idrissi@unismart.edu", demoHash, "Sara", "Idrissi", "+212600000007", rStudent);
            User uMalak = createUser(em, "malak@gmail.com", demoHash, "ben slim", "malak", null, rStudent);

            Department dInfo = new Department();
            dInfo.setCode("INFO");
            dInfo.setName("Informatique & Systèmes Distribués");
            dInfo.setDescription("Génie logiciel, Architecture SOA, IA et Réseaux");
            em.persist(dInfo);

            Department dMath = new Department();
            dMath.setCode("MATH");
            dMath.setName("Mathématiques Appliquées");
            dMath.setDescription("Analyse numérique et Statistiques");
            em.persist(dMath);

            SchoolClass cGl = new SchoolClass();
            cGl.setCode("GL-L3");
            cGl.setName("Licence 3 Génie Logiciel");
            cGl.setAcademicLevel("L3");
            cGl.setAcademicYear("2025-2026");
            cGl.setDepartment(dInfo);
            em.persist(cGl);

            SchoolClass cSoa = new SchoolClass();
            cSoa.setCode("SOA-M1");
            cSoa.setName("Master 1 Architecture SOA & Cloud");
            cSoa.setAcademicLevel("M1");
            cSoa.setAcademicYear("2025-2026");
            cSoa.setDepartment(dInfo);
            em.persist(cSoa);

            Course soa = createCourse(em, "SOA-301", "Architecture SOA et Services Web", 5, 2.0, 1, dInfo);
            Course java = createCourse(em, "JAVA-302", "Programmation Java Avancée", 5, 2.0, 1, dInfo);
            Course bdd = createCourse(em, "BDD-303", "Bases de Données Avancées", 4, 1.5, 1, dInfo);
            Course security = createCourse(em, "SEC-304", "Sécurité", 4, 1.0, 1, dInfo);

            Teacher t1 = new Teacher();
            t1.setUser(uProf1);
            t1.setEmployeeCode("ENS-2021-01");
            t1.setGrade("Professeur Habilité");
            t1.setSpecialization("Architecture SOA & Services Web");
            t1.setDepartment(dInfo);
            t1.getCourses().add(soa);
            em.persist(t1);

            Teacher t2 = new Teacher();
            t2.setUser(uProf2);
            t2.setEmployeeCode("ENS-2022-07");
            t2.setGrade("Maître de Conférences");
            t2.setSpecialization("Bases de Données");
            t2.setDepartment(dInfo);
            t2.getCourses().add(bdd);
            em.persist(t2);

            Teacher t3 = new Teacher();
            t3.setUser(uProf3);
            t3.setEmployeeCode("ENS-7253");
            t3.setGrade("Maître de Conférences");
            t3.setSpecialization("Sécurité Informatique");
            t3.setDepartment(dInfo);
            t3.getCourses().add(security);
            em.persist(t3);

            Teacher t4 = new Teacher();
            t4.setUser(uProf4);
            t4.setEmployeeCode("ENS-92760");
            t4.setGrade("Maître de Conférences");
            t4.setSpecialization("Java");
            t4.setDepartment(dInfo);
            t4.getCourses().add(java);
            em.persist(t4);

            Student s1 = new Student();
            s1.setUser(uStu1);
            s1.setStudentNumber("ETU-2025-101");
            s1.setBirthDate(LocalDate.of(2004, 5, 14));
            s1.setSchoolClass(cGl);
            s1.setIsTutor(true);
            s1.setTutorBio("Tutrice en Java, XML et Architecture SOA (moyenne 17/20).");
            s1.setTutorRatingAvg(4.8);
            s1.setAcademicStatus(AcademicStatus.EXCELLENT);
            em.persist(s1);

            Student s2 = new Student();
            s2.setUser(uStu2);
            s2.setStudentNumber("ETU-2025-102");
            s2.setBirthDate(LocalDate.of(2004, 9, 22));
            s2.setSchoolClass(cGl);
            s2.setAcademicStatus(AcademicStatus.AT_RISK);
            em.persist(s2);

            Student s3 = new Student();
            s3.setUser(uStu3);
            s3.setStudentNumber("ETU-2025-103");
            s3.setBirthDate(LocalDate.of(2003, 11, 8));
            s3.setSchoolClass(cSoa);
            s3.setIsTutor(true);
            s3.setTutorBio("Tutrice en Bases de Données et JAX-RS.");
            s3.setTutorRatingAvg(4.5);
            em.persist(s3);

            Student s4 = new Student();
            s4.setUser(uMalak);
            s4.setStudentNumber("ETU-230712");
            s4.setSchoolClass(cSoa);
            s4.setAcademicStatus(AcademicStatus.REGULAR);
            em.persist(s4);

            Enrollment e1 = createEnrollment(em, s1, soa);
            Enrollment e2 = createEnrollment(em, s1, java);
            Enrollment e3 = createEnrollment(em, s2, soa);
            Enrollment e4 = createEnrollment(em, s2, java);
            Enrollment e5 = createEnrollment(em, s2, bdd);
            Enrollment e6 = createEnrollment(em, s4, soa);
            Enrollment e7 = createEnrollment(em, s4, java);
            Enrollment e8 = createEnrollment(em, s4, bdd);
            Enrollment e9 = createEnrollment(em, s4, security);

            createGrade(em, e1, EvaluationType.DS, 17.5, 0.4, t1);
            createGrade(em, e1, EvaluationType.EXAM, 16.5, 0.6, t1);
            createGrade(em, e2, EvaluationType.DS, 16.0, 1.0, t4);
            createGrade(em, e3, EvaluationType.DS, 9.0, 0.4, t1);
            createGrade(em, e3, EvaluationType.EXAM, 6.5, 0.6, t1);
            createGrade(em, e4, EvaluationType.DS, 8.5, 1.0, t4);
            createGrade(em, e5, EvaluationType.DS, 12.5, 1.0, t2);
            createGrade(em, e6, EvaluationType.EXAM, 12.0, 1.0, t1);
            createGrade(em, e7, EvaluationType.EXAM, 12.0, 1.0, t4);
            createGrade(em, e8, EvaluationType.EXAM, 12.0, 1.0, t2);
            createGrade(em, e9, EvaluationType.EXAM, 12.0, 1.0, t3);

            for (int day : new int[]{5, 12, 19, 26}) {
                Absence ab = new Absence();
                ab.setStudent(s2);
                ab.setCourse(soa);
                ab.setAbsenceDate(LocalDate.of(2025, 10, day));
                ab.setDurationHours(2);
                ab.setJustified(false);
                ab.setRecordedByTeacher(t1);
                em.persist(ab);
            }

            Room r1 = createRoom(em, "SAL-A101", "Salle A101", RoomType.CLASSROOM, 40, "Vidéoprojecteur, Tableau blanc");
            Room r2 = createRoom(em, "LAB-INFO-1", "Laboratoire Informatique 1", RoomType.LAB, 30, "30 PC Java 17, Réseau fibre");
            createRoom(em, "AMPHI-B", "Amphithéâtre Ibn Khaldoun", RoomType.AMPHITHEATER, 200, "Sonorisation, Visioconférence");

            ScheduleEntry se = new ScheduleEntry();
            se.setSchoolClass(cGl);
            se.setCourse(soa);
            se.setTeacher(t1);
            se.setRoom(r2);
            se.setDayOfWeek(DayOfWeek.MONDAY);
            se.setStartTime(LocalTime.of(8, 30));
            se.setEndTime(LocalTime.of(10, 30));
            em.persist(se);

            TutorSkill skill = new TutorSkill();
            skill.setStudent(s1);
            skill.setCourse(soa);
            skill.setProficiencyNote("Moyenne 17/20 - Maîtrise SOAP, REST & XSD");
            em.persist(skill);

            AdministrativeRequest ar = new AdministrativeRequest();
            ar.setReferenceNumber("REQ-2026-0001");
            ar.setStudent(s1);
            ar.setRequestType(RequestType.ENROLLMENT_CERTIFICATE);
            ar.setDescription("Demande d'attestation de scolarité pour dossier de bourse.");
            ar.setStatus(RequestStatus.APPROVED);
            ar.setAdminComment("Attestation générée via AcademicService SOAP.");
            ar.setProcessedByUser(uStaff);
            em.persist(ar);

            AdministrativeRequest ar2 = new AdministrativeRequest();
            ar2.setReferenceNumber("REQ-2026-0002");
            ar2.setStudent(s2);
            ar2.setRequestType(RequestType.TRANSCRIPT);
            ar2.setDescription("Relevé de notes officiel du semestre 1.");
            ar2.setStatus(RequestStatus.PENDING);
            em.persist(ar2);

            AvailabilitySlot av = new AvailabilitySlot();
            av.setUser(uProf1);
            av.setDayOfWeek(DayOfWeek.THURSDAY);
            av.setStartTime(LocalTime.of(14, 0));
            av.setEndTime(LocalTime.of(17, 0));
            em.persist(av);

            Reservation res = new Reservation();
            res.setRoom(r1);
            res.setReservedByUser(uAdmin);
            res.setCourse(soa);
            res.setStartTime(LocalDateTime.now().plusDays(1).withHour(10).withMinute(0));
            res.setEndTime(LocalDateTime.now().plusDays(1).withHour(12).withMinute(0));
            res.setPurpose("Atelier SoapUI et Postman");
            em.persist(res);

            return s2.getId();
        });

        new SmartAdvisorService().evaluateStudent(studentAtRiskId, true);
    }

    private static Role persistRole(EntityManager em, RoleName name, String desc) {
        Role r = new Role(name, desc);
        em.persist(r);
        return r;
    }

    private static User createUser(EntityManager em, String email, String hash, String fn, String ln, String phone, Role role) {
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(hash);
        u.setFirstName(fn);
        u.setLastName(ln);
        u.setPhone(phone);
        u.getRoles().add(role);
        em.persist(u);
        return u;
    }

    private static Course createCourse(EntityManager em, String code, String title, int credits, double coeff, int sem, Department d) {
        Course c = new Course();
        c.setCode(code);
        c.setTitle(title);
        c.setCredits(credits);
        c.setCoefficient(coeff);
        c.setSemester(sem);
        c.setDepartment(d);
        em.persist(c);
        return c;
    }

    private static Enrollment createEnrollment(EntityManager em, Student s, Course c) {
        Enrollment e = new Enrollment();
        e.setStudent(s);
        e.setCourse(c);
        e.setAcademicYear("2025-2026");
        e.setEnrolledAt(LocalDate.of(2025, 9, 15));
        em.persist(e);
        return e;
    }

    private static void createGrade(EntityManager em, Enrollment e, EvaluationType type, double score, double weight, Teacher t) {
        Grade g = new Grade();
        g.setEnrollment(e);
        g.setEvaluationType(type);
        g.setScore(score);
        g.setWeight(weight);
        g.setGradedAt(LocalDate.now());
        g.setRecordedByTeacher(t);
        em.persist(g);
    }

    private static Room createRoom(EntityManager em, String code, String name, RoomType type, int cap, String equip) {
        Room r = new Room();
        r.setCode(code);
        r.setName(name);
        r.setRoomType(type);
        r.setCapacity(cap);
        r.setEquipment(equip);
        em.persist(r);
        return r;
    }
}
