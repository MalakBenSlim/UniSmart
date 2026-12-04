package edu.unismart.model;

import edu.unismart.model.enums.EvaluationType;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "grades")
public class Grade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "enrollment_id", nullable = false)
    private Enrollment enrollment;

    @Enumerated(EnumType.STRING)
    @Column(name = "evaluation_type", nullable = false, length = 30)
    private EvaluationType evaluationType;

    @Column(nullable = false)
    private Double score;

    @Column(nullable = false)
    private Double weight = 1.0;

    @Column(name = "graded_at", nullable = false)
    private LocalDate gradedAt = LocalDate.now();

    @Column(length = 255)
    private String comment;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "recorded_by_teacher_id")
    private Teacher recordedByTeacher;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Enrollment getEnrollment() {
        return enrollment;
    }

    public void setEnrollment(Enrollment enrollment) {
        this.enrollment = enrollment;
    }

    public EvaluationType getEvaluationType() {
        return evaluationType;
    }

    public void setEvaluationType(EvaluationType evaluationType) {
        this.evaluationType = evaluationType;
    }

    public Double getScore() {
        return score;
    }

    public void setScore(Double score) {
        this.score = score;
    }

    public Double getWeight() {
        return weight;
    }

    public void setWeight(Double weight) {
        this.weight = weight;
    }

    public LocalDate getGradedAt() {
        return gradedAt;
    }

    public void setGradedAt(LocalDate gradedAt) {
        this.gradedAt = gradedAt;
    }

    public String getComment() {
        return comment;
    }

    public void setComment(String comment) {
        this.comment = comment;
    }

    public Teacher getRecordedByTeacher() {
        return recordedByTeacher;
    }

    public void setRecordedByTeacher(Teacher recordedByTeacher) {
        this.recordedByTeacher = recordedByTeacher;
    }
}
