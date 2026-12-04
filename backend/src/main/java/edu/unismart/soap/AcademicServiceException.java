package edu.unismart.soap;

import edu.unismart.soap.dto.AcademicServiceFault;
import jakarta.xml.ws.WebFault;
import java.time.LocalDateTime;

@WebFault(name = "AcademicServiceFault", targetNamespace = "http://soap.unismart.edu/")
public class AcademicServiceException extends Exception {

    private final AcademicServiceFault faultInfo;

    public AcademicServiceException(String faultCode, String message) {
        super(message);
        this.faultInfo = new AcademicServiceFault(faultCode, message, LocalDateTime.now().toString());
    }

    public AcademicServiceException(String message, AcademicServiceFault faultInfo) {
        super(message);
        this.faultInfo = faultInfo;
    }

    public AcademicServiceFault getFaultInfo() {
        return faultInfo;
    }
}
