package edu.unismart.repository;

import edu.unismart.config.JpaUtil;
import edu.unismart.model.Course;
import edu.unismart.model.Teacher;
import java.util.List;
import java.util.Optional;

public class TeacherRepository extends GenericRepository<Teacher, Long> {

    public TeacherRepository() {
        super(Teacher.class);
    }

    public Optional<Teacher> findByUserId(Long userId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT DISTINCT t FROM Teacher t LEFT JOIN FETCH t.courses WHERE t.user.id = :userId", Teacher.class)
                        .setParameter("userId", userId)
                        .getResultStream()
                        .findFirst()
        );
    }

    public Optional<Teacher> findByIdWithCourses(Long id) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT DISTINCT t FROM Teacher t LEFT JOIN FETCH t.courses WHERE t.id = :id", Teacher.class)
                        .setParameter("id", id)
                        .getResultStream()
                        .findFirst()
        );
    }

    public List<Teacher> findAllWithCourses() {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT t FROM Teacher t LEFT JOIN FETCH t.courses ORDER BY t.user.lastName ASC", Teacher.class)
                        .getResultList()
        );
    }

    public void assignCourse(Long teacherId, Long courseId) {
        JpaUtil.executeVoidInTransaction(em -> {
            Teacher teacher = em.find(Teacher.class, teacherId);
            Course course = em.find(Course.class, courseId);
            if (teacher != null && course != null) {
                teacher.getCourses().add(course);
                em.merge(teacher);
            }
        });
    }

    public List<Teacher> findByCourseId(Long courseId) {
        return JpaUtil.executeReadOnly(em ->
                em.createQuery("SELECT t FROM Teacher t JOIN t.courses c WHERE c.id = :courseId", Teacher.class)
                        .setParameter("courseId", courseId)
                        .getResultList()
        );
    }
}
