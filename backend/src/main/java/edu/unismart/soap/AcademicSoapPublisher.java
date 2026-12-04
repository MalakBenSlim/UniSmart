package edu.unismart.soap;

import edu.unismart.config.AppBootstrapListener;
import jakarta.xml.ws.Endpoint;

/**
 * Publieur autonome du service SOAP AcademicService pour tests SoapUI et génération wsimport.
 */
public class AcademicSoapPublisher {

    public static final String PUBLISH_URL = "http://localhost:8085/ws/academic";

    public static void main(String[] args) {
        try {
            AppBootstrapListener.seedIfEmpty();
        } catch (Exception ex) {
            System.out.println("[SOAP Publisher] Base MySQL non connectée au démarrage, publication du contrat WSDL uniquement : " + ex.getMessage());
        }
        Endpoint.publish(PUBLISH_URL, new AcademicSoapServiceImpl());
        System.out.println("AcademicService SOAP publié sur : " + PUBLISH_URL);
        System.out.println("WSDL disponible à : " + PUBLISH_URL + "?wsdl");
    }
}
