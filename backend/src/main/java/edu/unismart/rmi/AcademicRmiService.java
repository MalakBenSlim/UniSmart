package edu.unismart.rmi;

import java.rmi.Remote;
import java.rmi.RemoteException;

/**
 * Interface distante Java RMI illustrant la correspondance entre middleware
 * objet distribué (Stub/Skeleton sur JRMP) et services Web SOA (SOAP/REST).
 */
public interface AcademicRmiService extends Remote {

    String getStudentSummary(Long studentId) throws RemoteException;

    double calculateStudentAverage(Long studentId) throws RemoteException;
}
