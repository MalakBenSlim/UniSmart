package edu.unismart.repository;

import edu.unismart.config.JpaUtil;
import edu.unismart.model.*;
import java.util.List;
import java.util.Optional;

public class AcademicRepository {

    public List<Department> findAllDepartments() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT d FROM Department d ORDER BY d.name ASC", Department.class).getResultList()
        );
    }

    public Optional<Department> findDepartmentById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(Department.class, id)));
    }

    public Department saveDepartment(Department dept) {
        return JpaUtil.executeInTransaction(em -> dept.getId() == null ? persist(em, dept) : em.merge(dept));
    }

    public void deleteDepartment(Long id) {
        JpaUtil.executeVoidInTransaction(em -> {
            Department d = em.find(Department.class, id);
            if (d != null) em.remove(d);
        });
    }

    public List<SchoolClass> findAllClasses() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT c FROM SchoolClass c ORDER BY c.code ASC", SchoolClass.class).getResultList()
        );
    }

    public Optional<SchoolClass> findClassById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(SchoolClass.class, id)));
    }

    public SchoolClass saveClass(SchoolClass sc) {
        return JpaUtil.executeInTransaction(em -> sc.getId() == null ? persist(em, sc) : em.merge(sc));
    }

    public void deleteClass(Long id) {
        JpaUtil.executeVoidInTransaction(em -> {
            SchoolClass c = em.find(SchoolClass.class, id);
            if (c != null) em.remove(c);
        });
    }

    public List<Course> findAllCourses() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT c FROM Course c ORDER BY c.code ASC", Course.class).getResultList()
        );
    }

    public Optional<Course> findCourseById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(Course.class, id)));
    }

    public Course saveCourse(Course course) {
        return JpaUtil.executeInTransaction(em -> course.getId() == null ? persist(em, course) : em.merge(course));
    }

    public void deleteCourse(Long id) {
        JpaUtil.executeVoidInTransaction(em -> {
            Course c = em.find(Course.class, id);
            if (c != null) em.remove(c);
        });
    }

    public List<Enrollment> findAllEnrollments() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT e FROM Enrollment e ORDER BY e.id DESC", Enrollment.class).getResultList()
        );
    }

    public List<Enrollment> findEnrollmentsByStudent(Long studentId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT e FROM Enrollment e WHERE e.student.id = :studentId ORDER BY e.course.code ASC", Enrollment.class)
                        .setParameter("studentId", studentId)
                        .getResultList()
        );
    }

    public boolean enrollmentExists(Long studentId, Long courseId, String academicYear) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT COUNT(e) FROM Enrollment e WHERE e.student.id = :studentId AND e.course.id = :courseId AND e.academicYear = :academicYear", Long.class)
                        .setParameter("studentId", studentId)
                        .setParameter("courseId", courseId)
                        .setParameter("academicYear", academicYear)
                        .getSingleResult() > 0
        );
    }

    public List<Enrollment> findEnrollmentsByCourse(Long courseId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT e FROM Enrollment e WHERE e.course.id = :courseId", Enrollment.class)
                        .setParameter("courseId", courseId)
                        .getResultList()
        );
    }

    public Optional<Enrollment> findEnrollmentById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(Enrollment.class, id)));
    }

    public Enrollment saveEnrollment(Enrollment enrollment) {
        return JpaUtil.executeInTransaction(em -> enrollment.getId() == null ? persist(em, enrollment) : em.merge(enrollment));
    }

    public void deleteEnrollment(Long id) {
        JpaUtil.executeVoidInTransaction(em -> {
            Enrollment e = em.find(Enrollment.class, id);
            if (e != null) em.remove(e);
        });
    }

    public List<Grade> findGradesByEnrollment(Long enrollmentId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT g FROM Grade g WHERE g.enrollment.id = :eid ORDER BY g.gradedAt ASC", Grade.class)
                        .setParameter("eid", enrollmentId)
                        .getResultList()
        );
    }

    public List<Grade> findGradesByStudent(Long studentId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT g FROM Grade g WHERE g.enrollment.student.id = :sid ORDER BY g.gradedAt DESC", Grade.class)
                        .setParameter("sid", studentId)
                        .getResultList()
        );
    }

    public List<Grade> findAllGrades() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT g FROM Grade g ORDER BY g.gradedAt DESC", Grade.class).getResultList()
        );
    }

    public Optional<Grade> findGradeById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(Grade.class, id)));
    }

    public Grade saveGrade(Grade grade) {
        return JpaUtil.executeInTransaction(em -> grade.getId() == null ? persist(em, grade) : em.merge(grade));
    }

    public void deleteGrade(Long id) {
        JpaUtil.executeVoidInTransaction(em -> {
            Grade g = em.find(Grade.class, id);
            if (g != null) em.remove(g);
        });
    }

    public List<Absence> findAllAbsences() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT a FROM Absence a ORDER BY a.absenceDate DESC", Absence.class).getResultList()
        );
    }

    public List<Absence> findAbsencesByStudent(Long studentId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT a FROM Absence a WHERE a.student.id = :sid ORDER BY a.absenceDate DESC", Absence.class)
                        .setParameter("sid", studentId)
                        .getResultList()
        );
    }

    public List<Absence> findAbsencesByStudentAndCourse(Long studentId, Long courseId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT a FROM Absence a WHERE a.student.id = :sid AND a.course.id = :cid ORDER BY a.absenceDate DESC", Absence.class)
                        .setParameter("sid", studentId)
                        .setParameter("cid", courseId)
                        .getResultList()
        );
    }

    public Optional<Absence> findAbsenceById(Long id) {
        return JpaUtil.executeReadOnly(em -> Optional.ofNullable(em.find(Absence.class, id)));
    }

    public Absence saveAbsence(Absence absence) {
        return JpaUtil.executeInTransaction(em -> absence.getId() == null ? persist(em, absence) : em.merge(absence));
    }

    public void deleteAbsence(Long id) {
        JpaUtil.executeVoidInTransaction(em -> {
            Absence a = em.find(Absence.class, id);
            if (a != null) em.remove(a);
        });
    }

    public List<ScheduleEntry> findAllScheduleEntries() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT s FROM ScheduleEntry s ORDER BY s.dayOfWeek ASC, s.startTime ASC", ScheduleEntry.class)
                        .getResultList()
        );
    }

    public List<ScheduleEntry> findSchedulesByClass(Long classId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT s FROM ScheduleEntry s WHERE s.schoolClass.id = :cid ORDER BY s.dayOfWeek ASC, s.startTime ASC", ScheduleEntry.class)
                        .setParameter("cid", classId)
                        .getResultList()
        );
    }

    public List<ScheduleEntry> findSchedulesByTeacher(Long teacherId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT s FROM ScheduleEntry s WHERE s.teacher.id = :tid ORDER BY s.dayOfWeek ASC, s.startTime ASC", ScheduleEntry.class)
                        .setParameter("tid", teacherId)
                        .getResultList()
        );
    }

    public ScheduleEntry saveScheduleEntry(ScheduleEntry entry) {
        return JpaUtil.executeInTransaction(em -> entry.getId() == null ? persist(em, entry) : em.merge(entry));
    }

    public void deleteScheduleEntry(Long id) {
        JpaUtil.executeVoidInTransaction(em -> {
            ScheduleEntry s = em.find(ScheduleEntry.class, id);
            if (s != null) em.remove(s);
        });
    }

    private <T> T persist(jakarta.persistence.EntityManager em, T entity) {
        em.persist(entity);
        return entity;
    }
}
