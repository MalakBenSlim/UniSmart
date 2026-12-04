package edu.unismart.soap;

import edu.unismart.soap.dto.*;
import jakarta.jws.WebMethod;
import jakarta.jws.WebParam;
import jakarta.jws.WebService;

@WebService(name = "AcademicService", targetNamespace = "http://soap.unismart.edu/")
public interface AcademicSoapService {

    @WebMethod(operationName = "getStudentById")
    StudentSoapDTO getStudentById(@WebParam(name = "studentId") Long studentId) throws AcademicServiceException;

    @WebMethod(operationName = "getStudentTranscript")
    TranscriptSoapDTO getStudentTranscript(
            @WebParam(name = "studentId") Long studentId,
            @WebParam(name = "academicYear") String academicYear
    ) throws AcademicServiceException;

    @WebMethod(operationName = "calculateAverage")
    AverageResultDTO calculateAverage(@WebParam(name = "studentId") Long studentId) throws AcademicServiceException;

    @WebMethod(operationName = "getAcademicStatus")
    AcademicStatusDTO getAcademicStatus(@WebParam(name = "studentId") Long studentId) throws AcademicServiceException;

    @WebMethod(operationName = "generateCertificate")
    CertificateSoapDTO generateCertificate(
            @WebParam(name = "studentId") Long studentId,
            @WebParam(name = "certificateType") String certificateType
    ) throws AcademicServiceException;
}
