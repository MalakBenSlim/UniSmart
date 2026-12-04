package edu.unismart.rmi;

import edu.unismart.service.AcademicManagementService;
import java.rmi.RemoteException;
import java.rmi.server.UnicastRemoteObject;
import java.util.Map;

/**
 * Implémentation Skeleton Java RMI réutilisant la couche métier UniSmart.
 */
public class AcademicRmiServiceImpl extends UnicastRemoteObject implements AcademicRmiService {

    private final transient AcademicManagementService academicService = new AcademicManagementService();

    public AcademicRmiServiceImpl() throws RemoteException {
        super();
    }

    @Override
    public String getStudentSummary(Long studentId) throws RemoteException {
        try {
            Map<String, Object> record = academicService.getStudentAcademicRecord(studentId);
            return "RMI[studentId=" + studentId + ", average=" + record.get("overallAverage") + "]";
        } catch (Exception ex) {
            throw new RemoteException("Erreur RMI lors de la lecture du dossier étudiant", ex);
        }
    }

    @Override
    public double calculateStudentAverage(Long studentId) throws RemoteException {
        try {
            Map<String, Object> record = academicService.getStudentAcademicRecord(studentId);
            Object avg = record.get("overallAverage");
            return avg instanceof Number n ? n.doubleValue() : 0.0;
        } catch (Exception ex) {
            throw new RemoteException("Erreur RMI lors du calcul de la moyenne", ex);
        }
    }
}
