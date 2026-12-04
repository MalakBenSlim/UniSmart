import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';
import {
  ExamAiService,
  ExamQuiz,
  GeneratedQuestion,
  QuestionType,
  QuizEvaluationResult
} from '../../core/services/exam-ai.service';

@Component({
  selector: 'app-exam-generator',
  standalone: true,
  imports: [FormsModule, DatePipe, DecimalPipe],
  template: `
    <div class="page-head">
      <div>
        <span class="badge badge-blue">Module Intelligent · PDF → Quiz &amp; Examens</span>
        <h2>AI Exam Generator</h2>
        <p>Importez un support de cours PDF pour générer QCM, Vrai/Faux, réponses courtes, exercices et corrections détaillées.</p>
      </div>
      <div class="tab-bar">
        @if (canAuthor()) {
          <button type="button" [class.active]="view() === 'generator'" (click)="view.set('generator')">Générateur IA (PDF)</button>
          <button type="button" [class.active]="view() === 'editor'" (click)="view.set('editor')" [disabled]="!draftQuiz()">
            Éditeur ({{ draftQuiz()?.questions?.length || 0 }})
          </button>
        }
        <button type="button" [class.active]="view() === 'catalog'" (click)="view.set('catalog')">
          {{ canAuthor() ? 'Quiz publiés & brouillons' : 'Quiz disponibles' }} ({{ quizzes().length }})
        </button>
      </div>
    </div>

    <!-- VUE 1 : GÉNÉRATEUR IA DEPUIS PDF (ENSEIGNANT / ADMIN) -->
    @if (view() === 'generator' && canAuthor()) {
      <div class="grid-2">
        <div class="card">
          <h3>1. Importer le support de cours (PDF)</h3>
          <label class="dropzone" [class.has-file]="selectedFileName()">
            <input type="file" accept=".pdf,.txt,.md" (change)="onFileSelected($event)" hidden>
            <div class="drop-icon">PDF</div>
            @if (extracting()) {
              <strong>Analyse du document en cours...</strong>
              <span class="sub">Extraction du texte et détection des concepts clés</span>
            } @else if (selectedFileName()) {
              <strong>{{ selectedFileName() }}</strong>
              <span class="sub">{{ courseText.length }} caractères extraits · Cliquer pour changer de fichier</span>
            } @else {
              <strong>Cliquez pour importer un cours PDF</strong>
              <span class="sub">Formats supportés : .pdf, .txt, .md</span>
            }
          </label>

          <div class="row-actions" style="margin:0.85rem 0;">
            <button type="button" class="btn btn-sm btn-outline" (click)="loadSampleCourse()">
              Charger un cours exemple (SOA / XML / REST)
            </button>
          </div>

          <div class="form-group">
            <label>Contenu extrait du cours (modifiable avant analyse)</label>
            <textarea class="form-control" rows="8" [(ngModel)]="courseText" name="courseText"
                      placeholder="Le texte extrait de votre PDF apparaîtra ici. Vous pouvez aussi coller ou compléter un chapitre..."></textarea>
          </div>

          @if (detectedConcepts().length > 0) {
            <div class="concepts-box">
              <span class="sub">Concepts clés détectés :</span>
              <div class="concepts-list">
                @for (c of detectedConcepts(); track c) {
                  <span class="badge badge-blue">{{ c }}</span>
                }
              </div>
            </div>
          }
        </div>

        <div class="card">
          <h3>2. Paramètres de génération IA</h3>
          <div class="form-group">
            <label>Titre du quiz / examen</label>
            <input class="form-control" [(ngModel)]="quizTitle" name="quizTitle" placeholder="Ex : Évaluation Chapitre 2 — Services SOAP & REST">
          </div>
          <div class="grid-2-tight">
            <div class="form-group">
              <label>Matière associée</label>
              <select class="form-control" [(ngModel)]="selectedCourseId" name="selectedCourseId">
                <option value="">-- Matière générale --</option>
                @for (c of courses(); track c.id) {
                  <option [value]="c.id">{{ c.code }} — {{ c.title }}</option>
                }
              </select>
            </div>
            <div class="form-group">
              <label>Durée (minutes)</label>
              <input class="form-control" type="number" min="5" max="180" [(ngModel)]="durationMinutes" name="durationMinutes">
            </div>
          </div>

          <div class="counts-grid">
            <div class="form-group">
              <label>Questions QCM</label>
              <input class="form-control" type="number" min="0" max="15" [(ngModel)]="genConfig.mcqCount" name="mcqCount">
            </div>
            <div class="form-group">
              <label>Questions Vrai / Faux</label>
              <input class="form-control" type="number" min="0" max="15" [(ngModel)]="genConfig.trueFalseCount" name="tfCount">
            </div>
            <div class="form-group">
              <label>Réponse courte</label>
              <input class="form-control" type="number" min="0" max="10" [(ngModel)]="genConfig.shortAnswerCount" name="saCount">
            </div>
            <div class="form-group">
              <label>Exercices + Correction</label>
              <input class="form-control" type="number" min="0" max="5" [(ngModel)]="genConfig.exerciseCount" name="exCount">
            </div>
          </div>

          <button type="button" class="btn btn-primary full-btn" (click)="generateDraft()" [disabled]="generating() || !courseText.trim()">
            @if (generating()) { <span class="spinner"></span> }
            Analyser le cours &amp; Générer les questions
          </button>
        </div>
      </div>
    }

    <!-- VUE 2 : ÉDITEUR DE QUESTIONS AVANT PUBLICATION -->
    @if (view() === 'editor' && canAuthor() && draftQuiz(); as draft) {
      <div class="card" style="margin-bottom:1.25rem;">
        <div class="editor-head">
          <div>
            <h3>Édition avant publication : {{ draft.title }}</h3>
            <p class="sub">{{ draft.questions.length }} questions · Source : {{ draft.sourceFilename || 'Saisie directe' }}</p>
          </div>
          <div class="row-actions">
            <button type="button" class="btn btn-outline" (click)="addQuestion()">+ Ajouter une question</button>
            <button type="button" class="btn btn-navy" (click)="saveDraft(false)">Enregistrer brouillon</button>
            <button type="button" class="btn btn-success" (click)="saveDraft(true)">Publier pour les étudiants</button>
          </div>
        </div>
      </div>

      <div class="questions-stack">
        @for (q of draft.questions; track q.id; let idx = $index) {
          <div class="card q-edit-card">
            <div class="q-edit-top">
              <div class="row-actions">
                <strong>Question {{ idx + 1 }}</strong>
                <select class="form-control" style="width:auto;padding:0.35rem 0.6rem;" [(ngModel)]="q.questionType" [name]="'qt'+idx">
                  <option value="MCQ">QCM</option>
                  <option value="TRUE_FALSE">Vrai / Faux</option>
                  <option value="SHORT_ANSWER">Réponse courte</option>
                  <option value="EXERCISE">Exercice</option>
                </select>
                <span class="badge badge-blue">{{ q.conceptTag }}</span>
              </div>
              <div class="row-actions">
                <label class="sub">Points :</label>
                <input class="form-control" type="number" min="1" max="20" style="width:70px;padding:0.35rem;" [(ngModel)]="q.points" [name]="'qp'+idx">
                <button type="button" class="btn btn-sm btn-danger" (click)="removeQuestion(idx)">Supprimer</button>
              </div>
            </div>

            <div class="form-group" style="margin-top:0.75rem;">
              <label>Énoncé</label>
              <textarea class="form-control" rows="2" [(ngModel)]="q.prompt" [name]="'qpr'+idx"></textarea>
            </div>

            @if (q.questionType === 'MCQ') {
              <div class="options-edit">
                <label class="sub">Choix QCM (4 propositions) :</label>
                @for (opt of q.options; track $index; let oi = $index) {
                  <input class="form-control" style="margin-top:0.35rem;" [(ngModel)]="q.options[oi]" [name]="'qopt'+idx+'_'+oi">
                }
              </div>
            }

            <div class="grid-2" style="margin-top:0.75rem;">
              <div class="form-group">
                <label>Réponse attendue / Proposition de correction</label>
                <textarea class="form-control" rows="2" [(ngModel)]="q.correctAnswer" [name]="'qca'+idx"></textarea>
              </div>
              <div class="form-group">
                <label>Explication pédagogique (affichée après correction)</label>
                <textarea class="form-control" rows="2" [(ngModel)]="q.explanation" [name]="'qex'+idx"></textarea>
              </div>
            </div>
          </div>
        }
      </div>
    }

    <!-- VUE 3 : CATALOGUE DES QUIZ & PASSAGE ÉTUDIANT -->
    @if (view() === 'catalog') {
      <div class="quiz-grid">
        @if (quizzes().length === 0) {
          <div class="card empty-state">Aucun quiz disponible pour le moment.</div>
        } @else {
          @for (quiz of quizzes(); track quiz.id) {
            <div class="card quiz-card">
              <div class="quiz-top">
                <span class="badge" [class]="quiz.published ? 'badge-green' : 'badge-orange'">
                  {{ quiz.published ? 'Publié' : 'Brouillon' }}
                </span>
                <span class="badge badge-gray">{{ quiz.questions.length }} questions · {{ quiz.durationMinutes }} min</span>
              </div>
              <h3 style="margin-top:0.65rem;">{{ quiz.title }}</h3>
              <p class="sub">{{ quiz.description || 'Évaluation générée par UniSmart AI Exam Generator.' }}</p>
              @if (quiz.sourceFilename) {
                <div class="source-pill">Source : {{ quiz.sourceFilename }}</div>
              }
              <div class="row-actions" style="margin-top:1rem;">
                <button type="button" class="btn btn-primary btn-sm" (click)="startQuiz(quiz)">Passer le quiz</button>
                @if (canAuthor()) {
                  <button type="button" class="btn btn-outline btn-sm" (click)="editQuiz(quiz)">Modifier</button>
                  <button type="button" class="btn btn-outline btn-sm" (click)="togglePublish(quiz)">
                    {{ quiz.published ? 'Dépublier' : 'Publier' }}
                  </button>
                  <button type="button" class="btn btn-danger btn-sm" (click)="deleteQuiz(quiz.id)">Supprimer</button>
                }
              </div>
            </div>
          }
        }
      </div>

      @if (pastResults().length > 0) {
        <div class="card" style="margin-top:1.5rem;">
          <h3>Historique de mes évaluations ({{ pastResults().length }})</h3>
          <div class="table-wrap" style="margin-top:0.75rem;">
            <table class="data-table">
              <thead><tr><th>Quiz</th><th>Score</th><th>Note / 20</th><th>Date</th></tr></thead>
              <tbody>
                @for (r of pastResults(); track $index) {
                  <tr>
                    <td><strong>{{ r.quizTitle }}</strong></td>
                    <td>{{ r.score }} / {{ r.maxScore }}</td>
                    <td><span class="badge" [class]="r.scoreOn20 >= 10 ? 'badge-green' : 'badge-orange'">{{ r.scoreOn20 | number:'1.1-2' }} / 20</span></td>
                    <td>{{ r.submittedAt | date:'dd/MM/yyyy HH:mm' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    }

    <!-- VUE 4 : PASSAGE DU QUIZ (ÉTUDIANT) -->
    @if (view() === 'take' && activeQuiz(); as quiz) {
      <div class="card" style="margin-bottom:1.25rem;">
        <div class="editor-head">
          <div>
            <span class="badge badge-blue">{{ quiz.courseCode || 'Évaluation' }} · {{ quiz.durationMinutes }} min</span>
            <h3 style="margin-top:0.4rem;">{{ quiz.title }}</h3>
          </div>
          <button type="button" class="btn btn-outline btn-sm" (click)="view.set('catalog')">Retour au catalogue</button>
        </div>
      </div>

      <div class="questions-stack">
        @for (q of quiz.questions; track q.id; let idx = $index) {
          <div class="card">
            <div class="q-edit-top">
              <span class="badge badge-blue">Q{{ idx + 1 }} · {{ typeLabel(q.questionType) }}</span>
              <span class="badge badge-gray">{{ q.points }} pt(s)</span>
            </div>
            <p class="q-prompt">{{ q.prompt }}</p>

            @if (q.questionType === 'MCQ' || q.questionType === 'TRUE_FALSE') {
              <div class="choices-list">
                @for (opt of q.options; track $index) {
                  <label class="choice-item" [class.selected]="studentAnswers[q.id] === opt">
                    <input type="radio" [name]="'ans_'+q.id" [value]="opt" [(ngModel)]="studentAnswers[q.id]">
                    <span>{{ opt }}</span>
                  </label>
                }
              </div>
            } @else if (q.questionType === 'SHORT_ANSWER') {
              <input class="form-control" [(ngModel)]="studentAnswers[q.id]" [name]="'ans_'+q.id" placeholder="Votre réponse courte...">
            } @else {
              <textarea class="form-control" rows="4" [(ngModel)]="studentAnswers[q.id]" [name]="'ans_'+q.id" placeholder="Rédigez votre démarche et votre solution..."></textarea>
            }
          </div>
        }
      </div>

      <div class="row-actions" style="justify-content:flex-end;margin-top:1.25rem;">
        <button type="button" class="btn btn-primary btn-lg" (click)="submitAnswers()">Valider &amp; Obtenir la correction</button>
      </div>
    }

    <!-- VUE 5 : RÉSULTAT, EXPLICATION DES ERREURS & RECOMMANDATIONS DE RÉVISION -->
    @if (view() === 'result' && lastResult(); as res) {
      <div class="card result-hero">
        <div>
          <span class="badge" [class]="res.scoreOn20 >= 10 ? 'badge-green' : 'badge-red'">
            {{ res.scoreOn20 >= 10 ? 'Quiz validé' : 'Révision recommandée' }}
          </span>
          <h2 style="margin-top:0.5rem;">Score : {{ res.score }} / {{ res.maxScore }} ({{ res.scoreOn20 | number:'1.1-2' }} / 20)</h2>
          <p class="sub">{{ res.quizTitle }}</p>
        </div>
        <div class="row-actions">
          <button type="button" class="btn btn-outline" (click)="view.set('catalog')">Retour aux quiz</button>
          <button type="button" class="btn btn-primary" (click)="retryActive()">Réessayer</button>
        </div>
      </div>

      <div class="card reco-card" style="margin-bottom:1.25rem;">
        <h3>Recommandations de révision personnalisées</h3>
        <ul>
          @for (rec of res.recommendations; track $index) {
            <li>{{ rec }}</li>
          }
        </ul>
      </div>

      <div class="questions-stack">
        @for (c of res.corrections; track c.questionId; let idx = $index) {
          <div class="card corr-card" [class.corr-ok]="c.correct" [class.corr-ko]="!c.correct">
            <div class="q-edit-top">
              <strong>Question {{ idx + 1 }} · {{ typeLabel(c.questionType) }}</strong>
              <span class="badge" [class]="c.correct ? 'badge-green' : 'badge-red'">
                {{ c.correct ? 'Correct' : 'À revoir' }} ({{ c.pointsEarned }} / {{ c.maxPoints }} pts)
              </span>
            </div>
            <p class="q-prompt">{{ c.prompt }}</p>
            <div class="corr-grid">
              <div><span class="sub">Votre réponse :</span><div class="ans-box">{{ c.givenAnswer || 'Aucune réponse' }}</div></div>
              <div><span class="sub">Réponse correcte / Correction :</span><div class="ans-box ok">{{ c.correctAnswer }}</div></div>
            </div>
            @if (c.explanation) {
              <div class="exp-box"><strong>Explication :</strong> {{ c.explanation }}</div>
            }
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .tab-bar { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .tab-bar button {
      border: 1px solid var(--border); background: #fff; color: var(--navy-700);
      padding: 0.5rem 0.9rem; border-radius: 8px; font-weight: 600; font-size: 0.84rem; cursor: pointer;
    }
    .tab-bar button.active { background: var(--navy-900); color: #fff; border-color: var(--navy-900); }
    .tab-bar button:disabled { opacity: 0.5; cursor: not-allowed; }
    .dropzone {
      display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
      border: 2px dashed #cbd5e1; border-radius: 12px; padding: 1.75rem 1rem; cursor: pointer;
      background: var(--bg); transition: all 0.16s ease; gap: 0.35rem;
    }
    .dropzone:hover, .dropzone.has-file { border-color: var(--blue-500); background: var(--blue-50); }
    .drop-icon {
      padding: 0.35rem 0.7rem; border-radius: 8px; background: var(--navy-900); color: #fff;
      font-weight: 800; font-size: 0.78rem; letter-spacing: 0.05em;
    }
    .concepts-box { margin-top: 0.75rem; }
    .concepts-list { display: flex; gap: 0.4rem; flex-wrap: wrap; margin-top: 0.4rem; }
    .grid-2-tight, .counts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    .full-btn { width: 100%; margin-top: 0.5rem; }
    .editor-head { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
    .questions-stack { display: flex; flex-direction: column; gap: 1rem; }
    .q-edit-top { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; }
    .quiz-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.25rem; }
    .quiz-top { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; }
    .source-pill { font-size: 0.76rem; color: var(--blue-600); background: var(--blue-50); padding: 0.25rem 0.6rem; border-radius: 6px; display: inline-block; margin-top: 0.35rem; }
    .q-prompt { font-weight: 600; color: var(--navy-900); margin: 0.75rem 0; }
    .choices-list { display: flex; flex-direction: column; gap: 0.5rem; }
    .choice-item {
      display: flex; align-items: center; gap: 0.65rem; padding: 0.7rem 0.9rem;
      border: 1px solid var(--border); border-radius: 9px; cursor: pointer; transition: all 0.14s ease;
    }
    .choice-item:hover { background: var(--bg); }
    .choice-item.selected { border-color: var(--blue-600); background: var(--blue-50); font-weight: 500; }
    .result-hero { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.25rem; }
    .reco-card { border-left: 4px solid var(--blue-600); }
    .reco-card ul { margin: 0.6rem 0 0; padding-left: 1.2rem; display: flex; flex-direction: column; gap: 0.4rem; }
    .corr-card.corr-ok { border-left: 4px solid var(--success); }
    .corr-card.corr-ko { border-left: 4px solid var(--danger); }
    .corr-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; margin-top: 0.5rem; }
    .ans-box { background: var(--bg); border: 1px solid var(--border); padding: 0.6rem 0.8rem; border-radius: 8px; font-size: 0.86rem; margin-top: 0.25rem; }
    .ans-box.ok { background: #f0fdf4; border-color: #bbf7d0; }
    .exp-box { margin-top: 0.75rem; padding: 0.65rem 0.85rem; background: var(--blue-50); border-radius: 8px; font-size: 0.85rem; color: var(--navy-800); }
    .sub { font-size: 0.8rem; color: var(--text-muted); }
    @media (max-width: 720px) { .corr-grid, .grid-2-tight, .counts-grid { grid-template-columns: 1fr; } }
  `]
})
export class ExamGeneratorComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly examAi = inject(ExamAiService);
  private readonly toast = inject(ToastService);

  readonly view = signal<'generator' | 'editor' | 'catalog' | 'take' | 'result'>('catalog');
  readonly courses = signal<any[]>([]);
  readonly quizzes = signal<ExamQuiz[]>([]);
  readonly draftQuiz = signal<ExamQuiz | null>(null);
  readonly activeQuiz = signal<ExamQuiz | null>(null);
  readonly lastResult = signal<QuizEvaluationResult | null>(null);
  readonly pastResults = signal<QuizEvaluationResult[]>([]);

  readonly selectedFileName = signal('');
  readonly extracting = signal(false);
  readonly generating = signal(false);
  readonly detectedConcepts = signal<string[]>([]);

  courseText = '';
  quizTitle = '';
  selectedCourseId = '';
  durationMinutes = 30;
  genConfig = { mcqCount: 3, trueFalseCount: 2, shortAnswerCount: 1, exerciseCount: 1 };
  studentAnswers: Record<number, string> = {};

  readonly canAuthor = computed(() => this.auth.hasAnyRole(['ADMIN', 'TEACHER']));

  ngOnInit(): void {
    this.view.set(this.canAuthor() ? 'generator' : 'catalog');
    this.api.listCourses().subscribe({ next: c => this.courses.set(c), error: () => {} });
    this.loadQuizzes();
    this.pastResults.set(this.examAi.getLocalResults());
  }

  loadQuizzes(): void {
    this.examAi.listQuizzes(!this.canAuthor()).subscribe(list => this.quizzes.set(list));
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.selectedFileName.set(file.name);
    if (!this.quizTitle) {
      this.quizTitle = 'Évaluation — ' + file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    }

    this.extracting.set(true);
    try {
      const text = await this.examAi.extractTextFromFile(file);
      if (text.length < 40) {
        this.toast.warning('Ce PDF semble contenir peu de texte brut (ex. PDF scanné). Collez ou complétez le texte du cours ci-dessous.');
      } else {
        this.courseText = text;
        this.toast.success(`Texte extrait avec succès (${text.length} caractères).`);
      }
    } catch {
      this.toast.error('Impossible de lire ce fichier PDF.');
    } finally {
      this.extracting.set(false);
    }
  }

  loadSampleCourse(): void {
    this.selectedFileName.set('Cours_SOA_Services_Web.pdf');
    this.quizTitle = 'Évaluation SOA : XML, SOAP, WSDL & REST';
    this.courseText =
      'Une Architecture Orientée Services (SOA) permet de structurer un système d\'information en services métier faiblement couplés et interopérables. ' +
      'SOAP est un protocole d\'échange de messages structurés en XML reposant sur une enveloppe, un en-tête et un corps. ' +
      'Le contrat WSDL décrit formellement les opérations, les types de messages et les points d\'accès exposés par un service web SOAP. ' +
      'Un schéma XSD permet de valider la structure, les cardinalités et les types de données d\'un document XML avant traitement. ' +
      'XPath est un langage d\'interrogation permettant de naviguer et filtrer les nœuds d\'un arbre XML. ' +
      'L\'architecture REST s\'appuie sur des ressources identifiées par des URI et manipulées via les méthodes HTTP standards GET, POST, PUT et DELETE. ' +
      'Dans Jakarta EE, JAX-WS gère les services SOAP et JAX-RS (Jersey) permet d\'exposer des API REST JSON sécurisées par jetons JWT.';
    this.toast.success('Support de cours exemple chargé.');
  }

  generateDraft(): void {
    if (!this.courseText.trim()) return;
    this.generating.set(true);
    const course = this.courses().find(c => String(c.id) === String(this.selectedCourseId));
    const res = this.examAi.generateQuestionsFromText(this.courseText, this.genConfig, course?.title || 'Cours Universitaire');
    this.detectedConcepts.set(res.concepts);

    this.draftQuiz.set({
      id: 0,
      title: this.quizTitle.trim() || 'Nouveau Quiz généré par IA',
      description: `Quiz généré automatiquement depuis ${this.selectedFileName() || 'le support de cours'}.`,
      courseId: course?.id,
      courseCode: course?.code,
      courseTitle: course?.title,
      sourceFilename: this.selectedFileName() || undefined,
      durationMinutes: this.durationMinutes || 30,
      published: false,
      createdAt: new Date().toISOString(),
      questions: res.questions
    });

    this.generating.set(false);
    this.view.set('editor');
    this.toast.success(`${res.questions.length} questions générées. Vous pouvez les modifier avant publication.`);
  }

  addQuestion(): void {
    const draft = this.draftQuiz();
    if (!draft) return;
    const newQ: GeneratedQuestion = {
      id: Date.now(),
      questionType: 'MCQ',
      prompt: 'Nouvelle question...',
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswer: 'Option A',
      explanation: 'Explication de la réponse correcte.',
      points: 2,
      conceptTag: 'Général'
    };
    this.draftQuiz.set({ ...draft, questions: [...draft.questions, newQ] });
  }

  removeQuestion(index: number): void {
    const draft = this.draftQuiz();
    if (!draft) return;
    this.draftQuiz.set({ ...draft, questions: draft.questions.filter((_, i) => i !== index) });
  }

  saveDraft(publish: boolean): void {
    const draft = this.draftQuiz();
    if (!draft) return;
    this.examAi.saveQuiz({ ...draft, published: publish }).subscribe(saved => {
      this.draftQuiz.set(saved);
      this.loadQuizzes();
      this.view.set('catalog');
      this.toast.success(publish ? 'Quiz publié ! Les étudiants peuvent maintenant le passer.' : 'Brouillon enregistré.');
    });
  }

  editQuiz(quiz: ExamQuiz): void {
    this.draftQuiz.set(JSON.parse(JSON.stringify(quiz)));
    this.view.set('editor');
  }

  togglePublish(quiz: ExamQuiz): void {
    this.examAi.publishQuiz(quiz, !quiz.published).subscribe(() => {
      this.toast.success(quiz.published ? 'Quiz dépublié.' : 'Quiz publié.');
      this.loadQuizzes();
    });
  }

  deleteQuiz(id: number): void {
    this.examAi.deleteQuiz(id).subscribe(() => {
      this.toast.success('Quiz supprimé.');
      this.loadQuizzes();
    });
  }

  startQuiz(quiz: ExamQuiz): void {
    this.activeQuiz.set(quiz);
    this.studentAnswers = {};
    this.view.set('take');
  }

  submitAnswers(): void {
    const quiz = this.activeQuiz();
    if (!quiz) return;
    this.examAi.submitQuiz(quiz, this.studentAnswers, this.auth.session()?.studentId).subscribe(res => {
      this.lastResult.set(res);
      this.pastResults.set(this.examAi.getLocalResults());
      this.view.set('result');
    });
  }

  retryActive(): void {
    const quiz = this.activeQuiz();
    if (quiz) this.startQuiz(quiz);
  }

  typeLabel(t: QuestionType): string {
    switch (t) {
      case 'MCQ': return 'QCM';
      case 'TRUE_FALSE': return 'Vrai / Faux';
      case 'SHORT_ANSWER': return 'Réponse courte';
      case 'EXERCISE': return 'Exercice';
    }
  }
}
