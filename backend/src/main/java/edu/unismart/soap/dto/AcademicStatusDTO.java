package edu.unismart.soap.dto;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlRootElement;

@XmlRootElement(name = "AcademicStatusDTO", namespace = "http://soap.unismart.edu/")
@XmlAccessorType(XmlAccessType.FIELD)
public class AcademicStatusDTO {

    private Long studentId;
    private String studentNumber;
    private String status;
    private Double overallAverage;
    private Integer activeAlertsCount;
    private String recommendationSummary;

    public AcademicStatusDTO() {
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

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Double getOverallAverage() {
        return overallAverage;
    }

    public void setOverallAverage(Double overallAverage) {
        this.overallAverage = overallAverage;
    }

    public Integer getActiveAlertsCount() {
        return activeAlertsCount;
    }

    public void setActiveAlertsCount(Integer activeAlertsCount) {
        this.activeAlertsCount = activeAlertsCount;
    }

    public String getRecommendationSummary() {
        return recommendationSummary;
    }

    public void setRecommendationSummary(String recommendationSummary) {
        this.recommendationSummary = recommendationSummary;
    }
}
