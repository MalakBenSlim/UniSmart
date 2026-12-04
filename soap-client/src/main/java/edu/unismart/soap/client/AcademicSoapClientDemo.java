package edu.unismart.soap.client;

import jakarta.xml.ws.Service;
import javax.xml.namespace.QName;
import java.net.URL;

/**
 * Démonstrateur de consommation dynamique ou par proxy wsimport du service SOAP AcademicService.
 *
 * Cycle complet :
 * 1. Démarrer AcademicSoapPublisher (ou Tomcat 10 sur /ws/academic?wsdl)
 * 2. Générer le proxy : mvn generate-sources -Dwsdl.url=http://localhost:8085/ws/academic?wsdl
 * 3. Utiliser directement AcademicService (généré dans target/generated-sources/wsimport)
 *    ou exécuter cette classe pour inspecter le WSDL.
 */
public class AcademicSoapClientDemo {

    public static void main(String[] args) throws Exception {
        String wsdlUrl = args.length > 0 ? args[0] : "http://localhost:8085/ws/academic?wsdl";
        URL url = new URL(wsdlUrl);
        QName qname = new QName("http://soap.unismart.edu/", "AcademicService");
        Service service = Service.create(url, qname);
        System.out.println("Connexion au contrat WSDL réussie : " + service.getServiceName());
        System.out.println("Ports exposés :");
        service.getPorts().forEachRemaining(p -> System.out.println(" - " + p));
    }
}
