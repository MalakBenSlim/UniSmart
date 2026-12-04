package edu.unismart.repository;

import edu.unismart.config.JpaUtil;
import edu.unismart.model.Student;
import java.util.List;
import java.util.Optional;

public class StudentRepository extends GenericRepository<Student, Long> {

    public StudentRepository() {
        super(Student.class);
    }

    public Optional<Student> findByUserId(Long userId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT s FROM Student s WHERE s.user.id = :userId", Student.class)
                        .setParameter("userId", userId)
                        .getResultStream()
                        .findFirst()
        );
    }

    public Optional<Student> findByStudentNumber(String studentNumber) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT s FROM Student s WHERE s.studentNumber = :num", Student.class)
                        .setParameter("num", studentNumber)
                        .getResultStream()
                        .findFirst()
        );
    }

    public List<Student> search(String query, Long classId, Long departmentId, String level) {
        return JpaUtil.executeReadOnly(em -> {
            StringBuilder jpql = new StringBuilder(
                    "SELECT s FROM Student s JOIN s.user u JOIN s.schoolClass sc JOIN sc.department d WHERE 1=1"
            );
            if (query != null && !query.isBlank()) {
                jpql.append(" AND (LOWER(u.firstName) LIKE :q OR LOWER(u.lastName) LIKE :q OR LOWER(u.email) LIKE :q OR LOWER(s.studentNumber) LIKE :q)");
            }
            if (classId != null) {
                jpql.append(" AND sc.id = :classId");
            }
            if (departmentId != null) {
                jpql.append(" AND d.id = :deptId");
            }
            if (level != null && !level.isBlank()) {
                jpql.append(" AND LOWER(sc.academicLevel) = LOWER(:level)");
            }
            jpql.append(" ORDER BY u.lastName ASC, u.firstName ASC");

            var typed = em.createQuery(jpql.toString(), Student.class);
            if (query != null && !query.isBlank()) {
                typed.setParameter("q", "%" + query.trim().toLowerCase() + "%");
            }
            if (classId != null) {
                typed.setParameter("classId", classId);
            }
            if (departmentId != null) {
                typed.setParameter("deptId", departmentId);
            }
            if (level != null && !level.isBlank()) {
                typed.setParameter("level", level.trim());
            }
            return typed.getResultList();
        });
    }

    public List<Student> findTutors(Long courseId) {
        return JpaUtil.executeReadOnly(em -> {
            if (courseId == null) {
                return em.createQuery(
                                "SELECT s FROM Student s WHERE s.isTutor = TRUE ORDER BY s.tutorRatingAvg DESC",
                                Student.class)
                        .getResultList();
            }
            return em.createQuery(
                            "SELECT DISTINCT ts.student FROM TutorSkill ts WHERE ts.student.isTutor = TRUE AND ts.course.id = :courseId ORDER BY ts.student.tutorRatingAvg DESC",
                            Student.class)
                    .setParameter("courseId", courseId)
                    .getResultList();
        });
    }
}
