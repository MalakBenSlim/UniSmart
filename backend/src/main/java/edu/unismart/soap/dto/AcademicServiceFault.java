package edu.unismart.soap.dto;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlRootElement;

@XmlRootElement(name = "AcademicServiceFault", namespace = "http://soap.unismart.edu/")
@XmlAccessorType(XmlAccessType.FIELD)
public class AcademicServiceFault {

    private String faultCode;
    private String faultMessage;
    private String timestamp;

    public AcademicServiceFault() {
    }

    public AcademicServiceFault(String faultCode, String faultMessage, String timestamp) {
        this.faultCode = faultCode;
        this.faultMessage = faultMessage;
        this.timestamp = timestamp;
    }

    public String getFaultCode() {
        return faultCode;
    }

    public void setFaultCode(String faultCode) {
        this.faultCode = faultCode;
    }

    public String getFaultMessage() {
        return faultMessage;
    }

    public void setFaultMessage(String faultMessage) {
        this.faultMessage = faultMessage;
    }

    public String getTimestamp() {
        return timestamp;
    }

    public void setTimestamp(String timestamp) {
        this.timestamp = timestamp;
    }
}
