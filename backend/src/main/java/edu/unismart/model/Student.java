package edu.unismart.model;

import edu.unismart.model.enums.AcademicStatus;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "students")
public class Student {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "student_number", nullable = false, unique = true, length = 30)
    private String studentNumber;

    @Column(name = "birth_date")
    private LocalDate birthDate;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "class_id", nullable = false)
    private SchoolClass schoolClass;

    @Column(name = "is_tutor", nullable = false)
    private Boolean isTutor = Boolean.FALSE;

    @Column(name = "tutor_bio", length = 500)
    private String tutorBio;

    @Column(name = "tutor_rating_avg", nullable = false)
    private Double tutorRatingAvg = 0.0;

    @Enumerated(EnumType.STRING)
    @Column(name = "academic_status", nullable = false, length = 30)
    private AcademicStatus academicStatus = AcademicStatus.REGULAR;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getStudentNumber() {
        return studentNumber;
    }

    public void setStudentNumber(String studentNumber) {
        this.studentNumber = studentNumber;
    }

    public LocalDate getBirthDate() {
        return birthDate;
    }

    public void setBirthDate(LocalDate birthDate) {
        this.birthDate = birthDate;
    }

    public SchoolClass getSchoolClass() {
        return schoolClass;
    }

    public void setSchoolClass(SchoolClass schoolClass) {
        this.schoolClass = schoolClass;
    }

    public Boolean getIsTutor() {
        return isTutor;
    }

    public void setIsTutor(Boolean isTutor) {
        this.isTutor = isTutor;
    }

    public String getTutorBio() {
        return tutorBio;
    }

    public void setTutorBio(String tutorBio) {
        this.tutorBio = tutorBio;
    }

    public Double getTutorRatingAvg() {
        return tutorRatingAvg;
    }

    public void setTutorRatingAvg(Double tutorRatingAvg) {
        this.tutorRatingAvg = tutorRatingAvg;
    }

    public AcademicStatus getAcademicStatus() {
        return academicStatus;
    }

    public void setAcademicStatus(AcademicStatus academicStatus) {
        this.academicStatus = academicStatus;
    }
}
