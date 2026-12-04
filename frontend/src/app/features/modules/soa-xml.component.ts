import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JsonPipe } from '@angular/common';
import { ApiService } from '../../core/services/api.service';
import { environment } from '../../../environments/environment';

type DistributedMode = 'RMI' | 'CORBA' | 'SOAP' | 'REST';

interface ModeSpec {
  id: DistributedMode;
  title: string;
  subtitle: string;
  clientSide: string;
  transport: string;
  serverSide: string;
  contract: string;
  interoperability: string;
  coupling: string;
  advantage: string;
  codeLabel: string;
  codeSnippet: string;
}

const DISTRIBUTED_SPECS: Record<DistributedMode, ModeSpec> = {
  RMI: {
    id: 'RMI',
    title: 'Java RMI (Remote Method Invocation)',
    subtitle: 'Middleware objet Java-à-Java',
    clientSide: 'Stub Java (java.rmi.Remote)',
    transport: 'JRMP / Sérialisation binaire Java',
    serverSide: 'Skeleton + RMI Registry (UnicastRemoteObject)',
    contract: 'Interface Java (AcademicRmiService.java)',
    interoperability: 'Limitée à la JVM (Java uniquement)',
    coupling: 'Fort (dépendance aux classes Java)',
    advantage: 'Appels distants transparents entre JVM sur réseau local.',
    codeLabel: 'backend/src/main/java/edu/unismart/rmi/AcademicRmiService.java',
    codeSnippet: `public interface AcademicRmiService extends Remote {
    String getStudentSummary(Long studentId) throws RemoteException;
    double calculateStudentAverage(Long studentId) throws RemoteException;
}
// Enregistrement : Naming.rebind("rmi://localhost:1099/AcademicRmi", impl);`
  },
  CORBA: {
    id: 'CORBA',
    title: 'OMG CORBA (Common Object Request Broker Architecture)',
    subtitle: 'Middleware objet multi-langages via ORB',
    clientSide: 'Stub généré depuis IDL (idlj)',
    transport: 'IIOP (Internet Inter-ORB Protocol)',
    serverSide: 'Skeleton POA + Object Request Broker (ORB)',
    contract: 'Fichier IDL (AcademicService.idl)',
    interoperability: 'Multi-langages (Java, C++, Python) mais lourd',
    coupling: 'Moyen à fort (ORB + configuration réseau IIOP)',
    advantage: 'Standard historique d\'intégration hétérogène avant le Web.',
    codeLabel: 'backend/src/main/resources/idl/AcademicService.idl',
    codeSnippet: `module unismart {
    struct StudentRecordIDL { long studentId; string fullName; double overallAverage; };
    interface AcademicCorbaService {
        StudentRecordIDL getStudentRecord(in long studentId) raises (AcademicFault);
        double calculateAverage(in long studentId) raises (AcademicFault);
    };
};`
  },
  SOAP: {
    id: 'SOAP',
    title: 'Service Web SOAP (Jakarta XML-WS & JAXB)',
    subtitle: 'Architecture SOA normalisée par contrat WSDL',
    clientSide: 'Proxy généré (wsimport depuis ?wsdl)',
    transport: 'HTTP + Enveloppe XML (JAXB)',
    serverSide: 'WSServlet + AcademicSoapServiceImpl (@WebService)',
    contract: 'Contrat WSDL + Schéma XSD (?wsdl)',
    interoperability: 'Totale (XML standard sur HTTP/HTTPS)',
    coupling: 'Faible (orienté contrat WSDL)',
    advantage: 'Idéal pour les échanges institutionnels typés (attestations, relevés).',
    codeLabel: 'Requête SOAP XML (AcademicService)',
    codeSnippet: `<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:soap="http://soap.unismart.edu/">
  <soapenv:Body>
    <soap:generateCertificate>
      <studentId>1</studentId>
      <certificateType>ENROLLMENT_CERTIFICATE</certificateType>
    </soap:generateCertificate>
  </soapenv:Body>
</soapenv:Envelope>`
  },
  REST: {
    id: 'REST',
    title: 'Service Web REST (JAX-RS / Jersey 3)',
    subtitle: 'Ressources Web légères orientées URI & JSON',
    clientSide: 'Client HTTP Angular (ApiService)',
    transport: 'HTTP/HTTPS (GET/POST/PUT/DELETE) + JSON',
    serverSide: 'Jersey ServletContainer + Ressources (@Path)',
    contract: 'URI Ressources + Codes HTTP (200, 201, 403, 409)',
    interoperability: 'Universelle (Web, Mobile, IoT, SPA)',
    coupling: 'Très faible (stateless, sans contrat rigide)',
    advantage: 'Adopté pour le portail Angular et le CRUD temps réel MySQL.',
    codeLabel: 'Endpoint REST UniSmart',
    codeSnippet: `GET /api/students/1/record HTTP/1.1
Authorization: Bearer <JWT_TOKEN>
Accept: application/json
--> 200 OK { "studentNumber": "ETU-2025-101", "overallAverage": 16.45 }`
  }
};

@Component({
  selector: 'app-soa-xml',
  standalone: true,
  imports: [FormsModule, JsonPipe],
  template: `
    <div class="page-head">
      <div>
        <h2>Console SOA · XML / XSD / XPath &amp; Applications Réparties</h2>
        <p>Validation XSD, requêtes XPath, contrat SOAP et correspondance complète RMI · CORBA · SOAP · REST.</p>
      </div>
    </div>

    <!-- NOUVELLE SECTION : CORRESPONDANCE APPLICATIONS RÉPARTIES (CRITÈRE B6) -->
    <div class="card" style="margin-bottom:1.25rem;">
      <div class="card-head">
        <div>
          <span class="badge badge-blue">Critère B6 · Applications Réparties vs Services Web</span>
          <h3 style="margin-top:0.35rem;">Simulateur de correspondance : RMI · CORBA · SOAP · REST</h3>
        </div>
        <div class="mode-pills">
          @for (m of modes; track m) {
            <button type="button" class="btn btn-sm"
                    [class]="selectedMode() === m ? 'btn-primary' : 'btn-outline'"
                    (click)="selectMode(m)">
              {{ m }}
            </button>
          }
        </div>
      </div>

      <!-- Schéma de chaîne d'appel répartie -->
      <div class="flow-diagram">
        <div class="flow-node">
          <span class="node-tag">1. Client</span>
          <strong>{{ currentSpec().clientSide }}</strong>
        </div>
        <div class="flow-arrow">→</div>
        <div class="flow-node accent">
          <span class="node-tag">2. Transport &amp; Format</span>
          <strong>{{ currentSpec().transport }}</strong>
        </div>
        <div class="flow-arrow">→</div>
        <div class="flow-node">
          <span class="node-tag">3. Serveur / Skeleton</span>
          <strong>{{ currentSpec().serverSide }}</strong>
        </div>
        <div class="flow-arrow">→</div>
        <div class="flow-node dark">
          <span class="node-tag">4. Couche Métier</span>
          <strong>AcademicManagementService</strong>
        </div>
      </div>

      <div class="b6-grid">
        <div class="b6-item"><span class="sub">Contrat d'interface</span><strong>{{ currentSpec().contract }}</strong></div>
        <div class="b6-item"><span class="sub">Interopérabilité</span><strong>{{ currentSpec().interoperability }}</strong></div>
        <div class="b6-item"><span class="sub">Couplage</span><strong>{{ currentSpec().coupling }}</strong></div>
        <div class="b6-item"><span class="sub">Apport dans UniSmart</span><strong>{{ currentSpec().advantage }}</strong></div>
      </div>

      <div style="margin-top:1rem;">
        <div class="card-head" style="margin-bottom:0.4rem;">
          <span class="sub">Artefact / Contrat : <code>{{ currentSpec().codeLabel }}</code></span>
          <button type="button" class="btn btn-sm btn-navy" (click)="simulateCall()">Simuler l'appel {{ selectedMode() }}</button>
        </div>
        <pre class="code-box">{{ currentSpec().codeSnippet }}</pre>
      </div>

      @if (simTrace().length > 0) {
        <div class="trace-box">
          <strong>Trace d'exécution ({{ selectedMode() }}) :</strong>
          <ul>
            @for (step of simTrace(); track $index) {
              <li>{{ step }}</li>
            }
          </ul>
        </div>
      }
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-head">
          <h3>Validation XML / XSD (JAXP)</h3>
          <button type="button" class="btn btn-sm btn-primary" (click)="runValidation()">Valider les 4 documents</button>
        </div>
        @if (validations()) {
          <div class="val-list">
            @for (item of validationItems(); track item.document) {
              <div class="list-row">
                <div><strong>{{ item.document }}</strong> <span class="sub">→ {{ item.schema }}</span></div>
                <span class="badge" [class]="item.valid ? 'badge-green' : 'badge-red'">{{ item.valid ? 'VALIDE' : 'INVALIDE' }}</span>
              </div>
            }
          </div>
        }
      </div>

      <div class="card">
        <div class="card-head">
          <h3>Requêtes XPath académiques</h3>
          <button type="button" class="btn btn-sm btn-navy" (click)="runDemoXpath()">Exécuter démo</button>
        </div>
        <div class="form-group">
          <label>Document cible</label>
          <select class="form-control" [(ngModel)]="docName" name="docName">
            <option value="student.xml">student.xml</option>
            <option value="academic-record.xml">academic-record.xml</option>
            <option value="administrative-request.xml">administrative-request.xml</option>
            <option value="teacher.xml">teacher.xml</option>
          </select>
        </div>
        <div class="form-group">
          <label>Expression XPath</label>
          <div style="display:flex;gap:0.5rem;">
            <input class="form-control" [(ngModel)]="xpathExpr" name="xpathExpr">
            <button type="button" class="btn btn-primary" (click)="evalCustom()">Évaluer</button>
          </div>
        </div>
        @if (xpathResult()) {
          <pre class="code-box">{{ xpathResult() | json }}</pre>
        }
      </div>
    </div>

    <div class="card" style="margin-top:1.25rem;">
      <h3>Contrat SOAP AcademicService (JAX-WS / JAXB)</h3>
      <p class="sub">WSDL exposé : <code>{{ wsdlUrl }}</code> · Opérations : <code>getStudentById</code>, <code>getStudentTranscript</code>, <code>calculateAverage</code>, <code>getAcademicStatus</code>, <code>generateCertificate</code></p>
      <pre class="code-box">{{ sampleSoapEnvelope }}</pre>
    </div>
  `,
  styles: [`
    .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.9rem; gap: 0.75rem; flex-wrap: wrap; }
    .mode-pills { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .flow-diagram {
      display: flex; align-items: stretch; gap: 0.5rem; flex-wrap: wrap; margin: 1rem 0;
      padding: 0.9rem; background: var(--bg); border: 1px solid var(--border); border-radius: 12px;
    }
    .flow-node {
      flex: 1; min-width: 165px; background: #fff; border: 1px solid var(--border); border-radius: 9px;
      padding: 0.65rem 0.85rem; display: flex; flex-direction: column; gap: 0.2rem;
    }
    .flow-node.accent { border-color: #93c5fd; background: var(--blue-50); }
    .flow-node.dark { background: var(--navy-900); color: #fff; border-color: var(--navy-900); }
    .flow-node.dark .node-tag { color: #93c5fd; }
    .node-tag { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; color: var(--blue-600); }
    .flow-node strong { font-size: 0.83rem; }
    .flow-arrow { display: flex; align-items: center; font-weight: 800; color: var(--blue-600); font-size: 1.1rem; }
    .b6-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.75rem; }
    .b6-item { background: var(--bg); border: 1px solid var(--border); border-radius: 8px; padding: 0.65rem 0.85rem; display: flex; flex-direction: column; gap: 0.2rem; }
    .b6-item strong { font-size: 0.84rem; color: var(--navy-900); }
    .trace-box { margin-top: 0.9rem; padding: 0.85rem 1rem; border-radius: 9px; background: #f0fdf4; border: 1px solid #bbf7d0; font-size: 0.84rem; }
    .trace-box ul { margin: 0.45rem 0 0; padding-left: 1.2rem; display: flex; flex-direction: column; gap: 0.25rem; }
    .list-row { display: flex; justify-content: space-between; align-items: center; padding: 0.55rem 0; border-bottom: 1px solid var(--border); }
    .code-box { background: var(--navy-900); color: #e2e8f0; padding: 1rem; border-radius: 10px; font-size: 0.8rem; overflow-x: auto; margin: 0; }
    .sub { font-size: 0.8rem; color: var(--text-muted); }
  `]
})
export class SoaXmlComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly wsdlUrl = environment.soapWsdlUrl;
  readonly validations = signal<any>(null);
  readonly validationItems = signal<any[]>([]);
  readonly xpathResult = signal<any>(null);

  readonly modes: DistributedMode[] = ['RMI', 'CORBA', 'SOAP', 'REST'];
  readonly selectedMode = signal<DistributedMode>('RMI');
  readonly currentSpec = computed(() => DISTRIBUTED_SPECS[this.selectedMode()]);
  readonly simTrace = signal<string[]>([]);

  docName = 'student.xml';
  xpathExpr = "//student[classCode='GL-L3']/fullName";

  readonly sampleSoapEnvelope = DISTRIBUTED_SPECS.SOAP.codeSnippet;

  ngOnInit(): void {
    this.runValidation();
    this.runDemoXpath();
  }

  selectMode(m: DistributedMode): void {
    this.selectedMode.set(m);
    this.simTrace.set([]);
  }

  simulateCall(): void {
    const mode = this.selectedMode();
    if (mode === 'RMI') {
      this.simTrace.set([
        '1. Client Java → Lookup dans RMI Registry (rmi://localhost:1099/AcademicRmi)',
        '2. Stub AcademicRmiService → Sérialisation binaire Java du paramètre studentId=1',
        '3. Transport JRMP → Réception par le Skeleton UnicastRemoteObject',
        '4. Exécution AcademicManagementService.getStudentAcademicRecord(1)',
        '5. Retour : "RMI[studentId=1, average=16.45]" (JVM-to-JVM)'
      ]);
    } else if (mode === 'CORBA') {
      this.simTrace.set([
        '1. Client → Résolution de référence distante via ORB (NamingContext)',
        '2. Stub IDL (AcademicService.idl) → Encodage CDR des arguments',
        '3. Transport IIOP → Acheminement vers le Skeleton POA côté serveur',
        '4. Exécution de getStudentRecord(1) sur l\'implémentation serveur',
        '5. Retour struct StudentRecordIDL { studentNumber: "ETU-2025-101", overallAverage: 16.45 }'
      ]);
    } else if (mode === 'SOAP') {
      this.simTrace.set([
        '1. Proxy wsimport (soap-client/) → Sérialisation JAXB en enveloppe SOAP XML',
        '2. Requête HTTP POST vers ' + this.wsdlUrl.replace('?wsdl', ''),
        '3. WSServlet → Désérialisation JAXB vers AcademicSoapServiceImpl',
        '4. Exécution métier & génération du certificat XML typé',
        '5. Réponse HTTP 200 OK avec enveloppe <soap:Envelope> (ou <soap:Fault> si erreur)'
      ]);
    } else {
      this.simTrace.set([
        '1. Client Angular (ApiService) → Requête HTTP GET /api/students/1/record + Header Authorization: Bearer <JWT>',
        '2. AuthFilter & RbacFilter → Vérification JWT et rôle autorisé',
        '3. Jersey JAX-RS → Appel StudentResource → AcademicManagementService',
        '4. Réponse HTTP 200 OK en JSON léger consommée directement par le navigateur'
      ]);
    }
  }

  runValidation(): void {
    this.api.validateAllXml().subscribe({
      next: res => {
        this.validations.set(res);
        this.validationItems.set(Object.values(res));
      },
      error: () => {}
    });
  }

  runDemoXpath(): void {
    this.api.runDemoXPath().subscribe({ next: res => this.xpathResult.set(res), error: () => {} });
  }

  evalCustom(): void {
    this.api.evaluateXPath(this.docName, this.xpathExpr).subscribe({
      next: res => this.xpathResult.set(res),
      error: err => this.xpathResult.set({ error: err.error?.message || 'Erreur XPath' })
    });
  }
}
