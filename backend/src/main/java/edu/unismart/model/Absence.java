package edu.unismart.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "absences")
public class Absence {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    @Column(name = "absence_date", nullable = false)
    private LocalDate absenceDate;

    @Column(name = "duration_hours", nullable = false)
    private Integer durationHours = 2;

    @Column(nullable = false)
    private Boolean justified = Boolean.FALSE;

    @Column(name = "justification_note", length = 255)
    private String justificationNote;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "recorded_by_teacher_id")
    private Teacher recordedByTeacher;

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

    public LocalDate getAbsenceDate() {
        return absenceDate;
    }

    public void setAbsenceDate(LocalDate absenceDate) {
        this.absenceDate = absenceDate;
    }

    public Integer getDurationHours() {
        return durationHours;
    }

    public void setDurationHours(Integer durationHours) {
        this.durationHours = durationHours;
    }

    public Boolean getJustified() {
        return justified;
    }

    public void setJustified(Boolean justified) {
        this.justified = justified;
    }

    public String getJustificationNote() {
        return justificationNote;
    }

    public void setJustificationNote(String justificationNote) {
        this.justificationNote = justificationNote;
    }

    public Teacher getRecordedByTeacher() {
        return recordedByTeacher;
    }

    public void setRecordedByTeacher(Teacher recordedByTeacher) {
        this.recordedByTeacher = recordedByTeacher;
    }
}
