package edu.unismart.soap.dto;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlRootElement;

@XmlRootElement(name = "AverageResultDTO", namespace = "http://soap.unismart.edu/")
@XmlAccessorType(XmlAccessType.FIELD)
public class AverageResultDTO {

    private Long studentId;
    private String studentNumber;
    private Double overallAverage;
    private Integer evaluatedCourses;
    private Integer validatedCredits;

    public AverageResultDTO() {
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public String getStudentNumber() {
        return studentNumber;
    }

    public void setStudentNumber(String studentNumber) {
        this.studentNumber = studentNumber;
    }

    public Double getOverallAverage() {
        return overallAverage;
    }

    public void setOverallAverage(Double overallAverage) {
        this.overallAverage = overallAverage;
    }

    public Integer getEvaluatedCourses() {
        return evaluatedCourses;
    }

    public void setEvaluatedCourses(Integer evaluatedCourses) {
        this.evaluatedCourses = evaluatedCourses;
    }

    public Integer getValidatedCredits() {
        return validatedCredits;
    }

    public void setValidatedCredits(Integer validatedCredits) {
        this.validatedCredits = validatedCredits;
    }
}
