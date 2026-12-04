package edu.unismart.model;

import jakarta.persistence.*;

@Entity
@Table(name = "tutor_skills", uniqueConstraints = {
        @UniqueConstraint(name = "uq_tutor_skill", columnNames = {"student_id", "course_id"})
})
public class TutorSkill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(name = "proficiency_note", length = 255)
    private String proficiencyNote;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
    }

    public Course getCourse() {
        return course;
    }

    public void setCourse(Course course) {
        this.course = course;
    }

    public String getProficiencyNote() {
        return proficiencyNote;
    }

    public void setProficiencyNote(String proficiencyNote) {
        this.proficiencyNote = proficiencyNote;
    }
}
