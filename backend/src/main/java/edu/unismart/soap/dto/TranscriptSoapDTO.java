package edu.unismart.soap.dto;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlElement;
import jakarta.xml.bind.annotation.XmlElementWrapper;
import jakarta.xml.bind.annotation.XmlRootElement;
import java.util.ArrayList;
import java.util.List;

@XmlRootElement(name = "TranscriptDTO", namespace = "http://soap.unismart.edu/")
@XmlAccessorType(XmlAccessType.FIELD)
public class TranscriptSoapDTO {

    private String studentNumber;
    private String studentName;
    private String academicYear;
    private String className;
    private Double overallAverage;
    private Integer validatedCredits;
    private String mention;

    @XmlElementWrapper(name = "courses")
    @XmlElement(name = "course")
    private List<CourseGradeSoapDTO> courses = new ArrayList<>();

    public TranscriptSoapDTO() {
    }

    public String getStudentNumber() {
        return studentNumber;
    }

    public void setStudentNumber(String studentNumber) {
        this.studentNumber = studentNumber;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getAcademicYear() {
        return academicYear;
    }

    public void setAcademicYear(String academicYear) {
        this.academicYear = academicYear;
    }

    public String getClassName() {
        return className;
    }

    public void setClassName(String className) {
        this.className = className;
    }

    public Double getOverallAverage() {
        return overallAverage;
    }

    public void setOverallAverage(Double overallAverage) {
        this.overallAverage = overallAverage;
    }

    public Integer getValidatedCredits() {
        return validatedCredits;
    }

    public void setValidatedCredits(Integer validatedCredits) {
        this.validatedCredits = validatedCredits;
    }

    public String getMention() {
        return mention;
    }

    public void setMention(String mention) {
        this.mention = mention;
    }

    public List<CourseGradeSoapDTO> getCourses() {
        return courses;
    }

    public void setCourses(List<CourseGradeSoapDTO> courses) {
        this.courses = courses;
    }
}
