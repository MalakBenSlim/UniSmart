package edu.unismart.service;

import edu.unismart.config.JpaUtil;
import edu.unismart.exception.BadRequestException;
import edu.unismart.exception.ConflictException;
import edu.unismart.exception.ResourceNotFoundException;
import edu.unismart.model.*;
import edu.unismart.model.enums.EvaluationType;
import edu.unismart.model.enums.RoleName;
import edu.unismart.repository.AcademicRepository;
import edu.unismart.repository.StudentRepository;
import edu.unismart.repository.TeacherRepository;
import edu.unismart.repository.UserRepository;
import edu.unismart.security.PasswordHasher;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;

/**
 * Service métier central pour la gestion académique (départements, classes, matières,
 * étudiants, enseignants, inscriptions, notes, absences et emplois du temps).
 */
public class AcademicManagementService {

    private final AcademicRepository academicRepo = new AcademicRepository();
    private final StudentRepository studentRepo = new StudentRepository();
    private final TeacherRepository teacherRepo = new TeacherRepository();
    private final UserRepository userRepo = new UserRepository();
    private final SmartAdvisorService advisorService = new SmartAdvisorService();

    // --- Départements ---
    public List<Department> listDepartments() {
        return academicRepo.findAllDepartments();
    }

    public Department createDepartment(String code, String name, String description) {
        if (code == null || code.isBlank() || name == null || name.isBlank()) {
            throw new BadRequestException("Code et nom du département obligatoires.");
        }
        Department d = new Department();
        d.setCode(code.trim().toUpperCase());
        d.setName(name.trim());
        d.setDescription(description);
        return academicRepo.saveDepartment(d);
    }

    public Department updateDepartment(Long id, String code, String name, String description) {
        Department d = academicRepo.findDepartmentById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Département introuvable : " + id));
        if (code != null && !code.isBlank()) d.setCode(code.trim().toUpperCase());
        if (name != null && !name.isBlank()) d.setName(name.trim());
        d.setDescription(description);
        return academicRepo.saveDepartment(d);
    }

    public void deleteDepartment(Long id) {
        academicRepo.deleteDepartment(id);
    }

    // --- Classes ---
    public List<SchoolClass> listClasses() {
        return academicRepo.findAllClasses();
    }

    public SchoolClass createClass(String code, String name, String level, String year, Long departmentId) {
        Department dept = academicRepo.findDepartmentById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Département introuvable : " + departmentId));
        SchoolClass sc = new SchoolClass();
        sc.setCode(code.trim().toUpperCase());
        sc.setName(name.trim());
        sc.setAcademicLevel(level);
        sc.setAcademicYear(year != null ? year : "2025-2026");
        sc.setDepartment(dept);
        return academicRepo.saveClass(sc);
    }

    public void deleteClass(Long id) {
        academicRepo.deleteClass(id);
    }

    // --- Matières ---
    public List<Course> listCourses() {
        return academicRepo.findAllCourses();
    }

    public Course createCourse(String code, String title, String description, Integer credits,
                               Double coefficient, Integer semester, Long departmentId) {
        Department dept = academicRepo.findDepartmentById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Département introuvable : " + departmentId));
        Course c = new Course();
        c.setCode(code.trim().toUpperCase());
        c.setTitle(title.trim());
        c.setDescription(description);
        c.setCredits(credits != null ? credits : 3);
        c.setCoefficient(coefficient != null ? coefficient : 1.0);
        c.setSemester(semester != null ? semester : 1);
        c.setDepartment(dept);
        return academicRepo.saveCourse(c);
    }

    public Course updateCourse(Long id, String title, String description, Integer credits, Double coefficient, Integer semester) {
        Course c = academicRepo.findCourseById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Matière introuvable : " + id));
        if (title != null && !title.isBlank()) c.setTitle(title.trim());
        if (description != null) c.setDescription(description);
        if (credits != null && credits > 0) c.setCredits(credits);
        if (coefficient != null && coefficient > 0) c.setCoefficient(coefficient);
        if (semester != null && semester > 0) c.setSemester(semester);
        return academicRepo.saveCourse(c);
    }

    public void deleteCourse(Long id) {
        academicRepo.deleteCourse(id);
    }

    // --- Étudiants ---
    public List<Student> searchStudents(String query, Long classId, Long departmentId, String level) {
        return studentRepo.search(query, classId, departmentId, level);
    }

    public Student getStudentById(Long id) {
        return studentRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Étudiant introuvable : " + id));
    }

    public Student createStudent(String email, String password, String firstName, String lastName,
                                 String phone, String studentNumber, LocalDate birthDate, Long classId) {
        if (userRepo.findByEmail(email).isPresent()) {
            throw new ConflictException("Cet e-mail est déjà utilisé.");
        }
        Role studentRole = userRepo.findRoleByName(RoleName.STUDENT)
                .orElseThrow(() -> new ResourceNotFoundException("Rôle STUDENT manquant."));
        SchoolClass sc = academicRepo.findClassById(classId)
                .orElseThrow(() -> new ResourceNotFoundException("Classe introuvable : " + classId));

        return JpaUtil.executeInTransaction(em -> {
            User u = new User();
            u.setEmail(email.trim().toLowerCase());
            u.setPasswordHash(PasswordHasher.hash(password != null && !password.isBlank() ? password : "UniSmart2026!"));
            u.setFirstName(firstName);
            u.setLastName(lastName);
            u.setPhone(phone);
            u.setActive(Boolean.TRUE);
            u.getRoles().add(em.merge(studentRole));
            em.persist(u);

            Student s = new Student();
            s.setUser(u);
            s.setStudentNumber(studentNumber != null && !studentNumber.isBlank()
                    ? studentNumber : "ETU-" + (System.currentTimeMillis() % 1000000));
            s.setBirthDate(birthDate);
            s.setSchoolClass(em.merge(sc));
            em.persist(s);
            return s;
        });
    }

    public Student updateStudent(Long id, String firstName, String lastName, String phone, Long classId) {
        Student s = getStudentById(id);
        User u = s.getUser();
        if (firstName != null && !firstName.isBlank()) u.setFirstName(firstName);
        if (lastName != null && !lastName.isBlank()) u.setLastName(lastName);
        if (phone != null) u.setPhone(phone);
        userRepo.update(u);

        if (classId != null) {
            SchoolClass sc = academicRepo.findClassById(classId)
                    .orElseThrow(() -> new ResourceNotFoundException("Classe introuvable : " + classId));
            s.setSchoolClass(sc);
        }
        return studentRepo.update(s);
    }

    public void deleteStudent(Long id) {
        Student s = getStudentById(id);
        Long userId = s.getUser().getId();
        studentRepo.deleteById(id);
        userRepo.deleteById(userId);
    }

    public Map<String, Object> getStudentAcademicRecord(Long studentId) {
        Student student = getStudentById(studentId);
        List<Enrollment> enrollments = academicRepo.findEnrollmentsByStudent(studentId);
        List<Absence> absences = academicRepo.findAbsencesByStudent(studentId);
        List<AcademicAlert> alerts = advisorService.getStudentRecommendations(studentId);

        List<Map<String, Object>> courseRecords = new ArrayList<>();
        double weightedSum = 0.0;
        double coeffSum = 0.0;
        int validatedCredits = 0;

        for (Enrollment e : enrollments) {
            List<Grade> grades = academicRepo.findGradesByEnrollment(e.getId());
            Double avg = advisorService.computeWeightedAverage(grades);
            if (avg != null) {
                weightedSum += avg * e.getCourse().getCoefficient();
                coeffSum += e.getCourse().getCoefficient();
                if (avg >= 10.0) {
                    validatedCredits += e.getCourse().getCredits();
                }
            }
            Map<String, Object> cr = new LinkedHashMap<>();
            cr.put("enrollmentId", e.getId());
            cr.put("courseCode", e.getCourse().getCode());
            cr.put("courseTitle", e.getCourse().getTitle());
            cr.put("credits", e.getCourse().getCredits());
            cr.put("coefficient", e.getCourse().getCoefficient());
            cr.put("average", avg);
            cr.put("grades", grades);
            courseRecords.add(cr);
        }

        double overallAvg = coeffSum > 0 ? Math.round((weightedSum / coeffSum) * 100.0) / 100.0 : 0.0;

        Map<String, Object> record = new LinkedHashMap<>();
        record.put("student", student);
        record.put("overallAverage", overallAvg);
        record.put("validatedCredits", validatedCredits);
        record.put("totalAbsences", absences.size());
        record.put("unjustifiedAbsences", absences.stream().filter(a -> !Boolean.TRUE.equals(a.getJustified())).count());
        record.put("courses", courseRecords);
        record.put("absences", absences);
        record.put("alerts", alerts);
        return record;
    }

    // --- Enseignants ---
    public List<Teacher> listTeachers() {
        return teacherRepo.findAllWithCourses();
    }

    public Teacher createTeacher(String email, String password, String firstName, String lastName,
                                 String phone, String employeeCode, String grade, String specialization, Long departmentId) {
        if (userRepo.findByEmail(email).isPresent()) {
            throw new ConflictException("Cet e-mail est déjà utilisé.");
        }
        Role teacherRole = userRepo.findRoleByName(RoleName.TEACHER)
                .orElseThrow(() -> new ResourceNotFoundException("Rôle TEACHER manquant."));
        Department dept = academicRepo.findDepartmentById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Département introuvable : " + departmentId));

        return JpaUtil.executeInTransaction(em -> {
            User u = new User();
            u.setEmail(email.trim().toLowerCase());
            u.setPasswordHash(PasswordHasher.hash(password != null && !password.isBlank() ? password : "UniSmart2026!"));
            u.setFirstName(firstName);
            u.setLastName(lastName);
            u.setPhone(phone);
            u.setActive(Boolean.TRUE);
            u.getRoles().add(em.merge(teacherRole));
            em.persist(u);

            Teacher t = new Teacher();
            t.setUser(u);
            t.setEmployeeCode(employeeCode != null && !employeeCode.isBlank()
                    ? employeeCode : "ENS-" + (System.currentTimeMillis() % 100000));
            t.setGrade(grade);
            t.setSpecialization(specialization);
            t.setDepartment(em.merge(dept));
            em.persist(t);
            return t;
        });
    }

    public Teacher assignCourseToTeacher(Long teacherId, Long courseId) {
        teacherRepo.findById(teacherId)
                .orElseThrow(() -> new ResourceNotFoundException("Enseignant introuvable : " + teacherId));
        academicRepo.findCourseById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Matière introuvable : " + courseId));
        teacherRepo.assignCourse(teacherId, courseId);
        return teacherRepo.findByIdWithCourses(teacherId).orElseThrow();
    }

    public void deleteTeacher(Long id) {
        Teacher t = teacherRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Enseignant introuvable : " + id));
        Long userId = t.getUser().getId();
        teacherRepo.deleteById(id);
        userRepo.deleteById(userId);
    }

    // --- Inscriptions, Notes, Absences, Emplois du temps ---
    public List<Enrollment> listEnrollments(Long studentId) {
        return studentId != null ? academicRepo.findEnrollmentsByStudent(studentId) : academicRepo.findAllEnrollments();
    }

    public Enrollment enrollStudent(Long studentId, Long courseId, String academicYear) {
        Student s = getStudentById(studentId);
        Course c = academicRepo.findCourseById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Matière introuvable : " + courseId));
        String year = academicYear != null && !academicYear.isBlank() ? academicYear : "2025-2026";
        if (academicRepo.enrollmentExists(studentId, courseId, year)) {
            throw new ConflictException("Cet étudiant est déjà inscrit à cette matière pour l'année " + year + ".");
        }
        Enrollment e = new Enrollment();
        e.setStudent(s);
        e.setCourse(c);
        e.setAcademicYear(year);
        e.setEnrolledAt(LocalDate.now());
        e.setStatus("ACTIVE");
        return academicRepo.saveEnrollment(e);
    }

    public List<Grade> listGrades(Long studentId) {
        return studentId != null ? academicRepo.findGradesByStudent(studentId) : academicRepo.findAllGrades();
    }

    public Grade recordGrade(Long enrollmentId, EvaluationType type, Double score, Double weight,
                             String comment, Long teacherUserId) {
        if (score == null || score < 0 || score > 20) {
            throw new BadRequestException("La note doit être comprise entre 0 et 20.");
        }
        Enrollment enrollment = academicRepo.findEnrollmentById(enrollmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Inscription introuvable : " + enrollmentId));

        Grade g = new Grade();
        g.setEnrollment(enrollment);
        g.setEvaluationType(type != null ? type : EvaluationType.EXAM);
        g.setScore(score);
        g.setWeight(weight != null && weight > 0 ? weight : 1.0);
        g.setGradedAt(LocalDate.now());
        g.setComment(comment);
        if (teacherUserId != null) {
            teacherRepo.findByUserId(teacherUserId).ifPresent(g::setRecordedByTeacher);
        }
        Grade saved = academicRepo.saveGrade(g);
        advisorService.evaluateStudent(enrollment.getStudent().getId(), true);
        return saved;
    }

    public List<Absence> listAbsences(Long studentId) {
        return studentId != null ? academicRepo.findAbsencesByStudent(studentId) : academicRepo.findAllAbsences();
    }

    public Absence recordAbsence(Long studentId, Long courseId, LocalDate date, Integer hours,
                                 Boolean justified, String note, Long teacherUserId) {
        Student s = getStudentById(studentId);
        Course c = academicRepo.findCourseById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Matière introuvable : " + courseId));
        Absence a = new Absence();
        a.setStudent(s);
        a.setCourse(c);
        a.setAbsenceDate(date != null ? date : LocalDate.now());
        a.setDurationHours(hours != null && hours > 0 ? hours : 2);
        a.setJustified(Boolean.TRUE.equals(justified));
        a.setJustificationNote(note);
        if (teacherUserId != null) {
            teacherRepo.findByUserId(teacherUserId).ifPresent(a::setRecordedByTeacher);
        }
        Absence saved = academicRepo.saveAbsence(a);
        advisorService.evaluateStudent(studentId, true);
        return saved;
    }

    public Absence justifyAbsence(Long absenceId, String note) {
        Absence a = academicRepo.findAbsenceById(absenceId)
                .orElseThrow(() -> new ResourceNotFoundException("Absence introuvable : " + absenceId));
        a.setJustified(Boolean.TRUE);
        a.setJustificationNote(note);
        Absence saved = academicRepo.saveAbsence(a);
        advisorService.evaluateStudent(a.getStudent().getId(), false);
        return saved;
    }

    public List<ScheduleEntry> listSchedules(Long classId, Long teacherId) {
        if (classId != null) return academicRepo.findSchedulesByClass(classId);
        if (teacherId != null) return academicRepo.findSchedulesByTeacher(teacherId);
        return academicRepo.findAllScheduleEntries();
    }

    public ScheduleEntry createScheduleEntry(Long classId, Long courseId, Long teacherId, Long roomId,
                                             DayOfWeek day, LocalTime start, LocalTime end) {
        if (start == null || end == null || !end.isAfter(start)) {
            throw new BadRequestException("L'heure de fin doit être postérieure à l'heure de début.");
        }
        ScheduleEntry entry = new ScheduleEntry();
        entry.setSchoolClass(academicRepo.findClassById(classId)
                .orElseThrow(() -> new ResourceNotFoundException("Classe introuvable.")));
        entry.setCourse(academicRepo.findCourseById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Matière introuvable.")));
        entry.setTeacher(teacherRepo.findById(teacherId)
                .orElseThrow(() -> new ResourceNotFoundException("Enseignant introuvable.")));
        entry.setRoom(new edu.unismart.repository.OperationsRepository().findRoomById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Salle introuvable.")));
        entry.setDayOfWeek(day);
        entry.setStartTime(start);
        entry.setEndTime(end);
        return academicRepo.saveScheduleEntry(entry);
    }
}
