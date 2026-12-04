import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export type QuestionType = 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'EXERCISE';

export interface GeneratedQuestion {
  id: number;
  questionType: QuestionType;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  points: number;
  conceptTag: string;
}

export interface ExamQuiz {
  id: number;
  title: string;
  description: string;
  courseId?: number;
  courseCode?: string;
  courseTitle?: string;
  sourceFilename?: string;
  durationMinutes: number;
  published: boolean;
  createdAt: string;
  questions: GeneratedQuestion[];
}

export interface QuestionCorrection {
  questionId: number;
  questionType: QuestionType;
  prompt: string;
  givenAnswer: string;
  correctAnswer: string;
  correct: boolean;
  pointsEarned: number;
  maxPoints: number;
  explanation: string;
  conceptTag: string;
}

export interface QuizEvaluationResult {
  quizId: number;
  quizTitle: string;
  score: number;
  maxScore: number;
  scoreOn20: number;
  corrections: QuestionCorrection[];
  recommendations: string[];
  submittedAt: string;
}

export interface GenerationConfig {
  mcqCount: number;
  trueFalseCount: number;
  shortAnswerCount: number;
  exerciseCount: number;
}

const LOCAL_QUIZZES_KEY = 'unismart_ai_quizzes_v1';
const LOCAL_RESULTS_KEY = 'unismart_ai_results_v1';

@Injectable({ providedIn: 'root' })
export class ExamAiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/exams`;

  // --- 1. Extraction de texte depuis un fichier PDF ou texte ---
  async extractTextFromFile(file: File): Promise<string> {
    if (file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt') || file.name.toLowerCase().endsWith('.md')) {
      return await file.text();
    }

    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const rawLatin = new TextDecoder('latin1').decode(bytes);
    const chunks: string[] = [];

    // Extraire les flux PDF (y compris FlateDecode compressés)
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match: RegExpExecArray | null;

    while ((match = streamRegex.exec(rawLatin)) !== null) {
      const startOffset = match.index + match[0].indexOf(match[1]);
      const streamBytes = bytes.slice(startOffset, startOffset + match[1].length);
      let decoded = match[1];

      if (typeof DecompressionStream !== 'undefined') {
        const inflated = await this.tryInflate(streamBytes);
        if (inflated) {
          decoded = inflated;
        }
      }
      const textFromStream = this.extractPdfTextOperators(decoded);
      if (textFromStream.trim()) {
        chunks.push(textFromStream);
      }
    }

    // Fallback si le PDF contient du texte hors flux standard
    if (chunks.join(' ').trim().length < 40) {
      const direct = this.extractPdfTextOperators(rawLatin);
      if (direct.trim()) {
        chunks.push(direct);
      }
    }

    const cleaned = chunks
      .join('\n')
      .replace(/\s+/g, ' ')
      .replace(/ ([.,;:!?])/g, '$1')
      .trim();

    return cleaned;
  }

  private async tryInflate(data: Uint8Array): Promise<string | null> {
    for (const format of ['deflate', 'deflate-raw'] as const) {
      try {
        const ds = new DecompressionStream(format);
        const writer = ds.writable.getWriter();
        await writer.write(new Uint8Array(data));
        await writer.close();
        const out = await new Response(ds.readable).arrayBuffer();
        return new TextDecoder('latin1').decode(out);
      } catch {
        // essayer le format suivant
      }
    }
    return null;
  }

  private extractPdfTextOperators(streamText: string): string {
    const parts: string[] = [];
    // Opérateurs (...) Tj
    const tjRegex = /\(((?:\\.|[^\\()])*)\)\s*Tj/g;
    let m: RegExpExecArray | null;
    while ((m = tjRegex.exec(streamText)) !== null) {
      parts.push(this.unescapePdfString(m[1]));
    }
    // Opérateurs [(...) ...] TJ
    const tjArrRegex = /\[([\s\S]*?)\]\s*TJ/g;
    while ((m = tjArrRegex.exec(streamText)) !== null) {
      const inner = m[1];
      const strRegex = /\(((?:\\.|[^\\()])*)\)/g;
      let sm: RegExpExecArray | null;
      const lineParts: string[] = [];
      while ((sm = strRegex.exec(inner)) !== null) {
        lineParts.push(this.unescapePdfString(sm[1]));
      }
      if (lineParts.length) {
        parts.push(lineParts.join(''));
      }
    }
    return parts.join(' ');
  }

  private unescapePdfString(s: string): string {
    return s
      .replace(/\\n/g, ' ')
      .replace(/\\r/g, ' ')
      .replace(/\\t/g, ' ')
      .replace(/\\\(/g, '(')
      .replace(/\\\)/g, ')')
      .replace(/\\\\/g, '\\');
  }

  // --- 2. Génération IA structurée à partir du contenu du cours ---
  generateQuestionsFromText(courseText: string, config: GenerationConfig, courseTitle = 'Cours'): {
    concepts: string[];
    questions: GeneratedQuestion[];
  } {
    const sentences = courseText
      .split(/(?<=[.!?])\s+|\n+/)
      .map(s => s.trim())
      .filter(s => s.length >= 28 && s.length <= 280);

    const concepts = this.extractConcepts(courseText, courseTitle);
    const definitions = sentences.filter(s =>
      /\b(est|sont|permet|désigne|consiste|définit|repose|utilise|garantit|is|are|allows|defines)\b/i.test(s)
    );
    const pool = definitions.length >= 3 ? definitions : sentences;

    const questions: GeneratedQuestion[] = [];
    let nextId = Date.now();

    // A. Questions QCM
    for (let i = 0; i < config.mcqCount; i++) {
      const concept = concepts[i % concepts.length] || courseTitle;
      const sentence = pool[i % Math.max(1, pool.length)] || `${concept} est un élément fondamental étudié dans ${courseTitle}.`;
      const distractors = this.pickDistractors(concepts, concept, 3);
      const options = this.shuffle([
        this.shorten(sentence, 105),
        ...distractors.map(d => `Mécanisme exclusivement réservé à ${d} sans lien avec ${concept}.`)
      ]);

      questions.push({
        id: nextId++,
        questionType: 'MCQ',
        prompt: `D'après le cours, quelle affirmation caractérise le mieux « ${concept} » ?`,
        options,
        correctAnswer: this.shorten(sentence, 105),
        explanation: `Extrait du cours : ${sentence}`,
        points: 2,
        conceptTag: concept
      });
    }

    // B. Questions Vrai / Faux
    for (let i = 0; i < config.trueFalseCount; i++) {
      const concept = concepts[(i + 1) % concepts.length] || courseTitle;
      const sentence = pool[(i + 2) % Math.max(1, pool.length)] || `${concept} joue un rôle clé dans ${courseTitle}.`;
      const makeTrue = i % 2 === 0;
      const other = concepts.find(c => c !== concept) || 'un module externe non standardisé';

      const statement = makeTrue
        ? sentence
        : `${concept} ne présente aucun lien fonctionnel avec ${courseTitle} et s'oppose systématiquement à ${other}.`;

      questions.push({
        id: nextId++,
        questionType: 'TRUE_FALSE',
        prompt: `Vrai ou Faux : ${statement}`,
        options: ['Vrai', 'Faux'],
        correctAnswer: makeTrue ? 'Vrai' : 'Faux',
        explanation: makeTrue
          ? `Affirmation conforme au document de cours : « ${sentence} »`
          : `Faux : dans le cours, « ${concept} » est bien un concept central articulé avec ${other}.`,
        points: 1,
        conceptTag: concept
      });
    }

    // C. Questions à réponse courte
    for (let i = 0; i < config.shortAnswerCount; i++) {
      const concept = concepts[(i + 2) % concepts.length] || courseTitle;
      const sentence = pool[(i + 3) % Math.max(1, pool.length)] || `${concept} structure l'architecture et les échanges décrits dans le cours.`;
      questions.push({
        id: nextId++,
        questionType: 'SHORT_ANSWER',
        prompt: `Expliquez brièvement le rôle et l'intérêt de « ${concept} » dans le cadre de ${courseTitle}.`,
        options: [],
        correctAnswer: sentence,
        explanation: `Éléments attendus dans la réponse : ${sentence}`,
        points: 3,
        conceptTag: concept
      });
    }

    // D. Exercices pratiques avec proposition de correction
    for (let i = 0; i < config.exerciseCount; i++) {
      const c1 = concepts[i % concepts.length] || courseTitle;
      const c2 = concepts[(i + 1) % concepts.length] || 'validation';
      const refSentence = pool[i % Math.max(1, pool.length)] || '';
      questions.push({
        id: nextId++,
        questionType: 'EXERCISE',
        prompt: `Exercice d'application ${i + 1} : Concevez un cas concret mettant en œuvre « ${c1} » et « ${c2} ». Précisez les étapes clés, les entrées/sorties et les contrôles à effectuer.`,
        options: [],
        correctAnswer: `1) Identifier le besoin autour de ${c1}. 2) Structurer le flux avec ${c2}. 3) Vérifier la conformité : ${this.shorten(refSentence, 120)}`,
        explanation: `Proposition de correction : Une bonne réponse doit décrire l'architecture autour de ${c1}, son intégration avec ${c2} et les critères de validation vus en cours.`,
        points: 5,
        conceptTag: `${c1} / ${c2}`
      });
    }

    return { concepts, questions };
  }

  private extractConcepts(text: string, fallback: string): string[] {
    const found = new Set<string>();
    // Acronymes et termes techniques (SOAP, WSDL, REST, XSD, XPath, UML, JPA, SQL, HTTP...)
    const acronyms = text.match(/\b[A-Z][A-Z0-9-]{2,12}\b/g) || [];
    for (const a of acronyms) {
      if (!['PDF', 'THE', 'AND', 'FOR', 'LES', 'DES', 'UNE', 'PAR', 'AVEC'].includes(a)) {
        found.add(a);
      }
    }
    // Mots significatifs capitalisés ou fréquents
    const words = text.match(/\b[A-ZÀ-ÖÙ-Ý][a-zà-öù-ÿ]{4,22}\b/g) || [];
    for (const w of words) {
      if (!['Cette', 'Dans', 'Pour', 'Avec', 'Comme', 'Ainsi', 'Selon', 'Entre', 'Chaque', 'Toutes'].includes(w)) {
        found.add(w);
      }
    }
    if (found.size < 4) {
      const longWords = text.toLowerCase().match(/\b[a-zà-öù-ÿ]{6,18}\b/g) || [];
      for (const lw of longWords.slice(0, 8)) {
        found.add(lw.charAt(0).toUpperCase() + lw.slice(1));
      }
    }
    const list = Array.from(found).slice(0, 12);
    return list.length > 0 ? list : [fallback, 'Architecture', 'Modélisation', 'Validation'];
  }

  private pickDistractors(concepts: string[], exclude: string, count: number): string[] {
    const others = concepts.filter(c => c !== exclude);
    const defaults = ['la couche réseau physique', 'le stockage binaire brut', 'la compilation statique'];
    while (others.length < count) {
      others.push(defaults[others.length % defaults.length]);
    }
    return others.slice(0, count);
  }

  private shorten(text: string, max: number): string {
    return text.length <= max ? text : text.slice(0, max - 1).trim() + '…';
  }

  private shuffle<T>(arr: T[]): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  // --- 3. Persistance (API REST + fallback localStorage si WAR non redéployé) ---
  listQuizzes(publishedOnly = false): Observable<ExamQuiz[]> {
    return this.http.get<any[]>(this.base).pipe(
      map(list => list.map(q => this.normalizeApiQuiz(q))),
      tap(list => {
        if (list.length > 0) {
          localStorage.setItem(LOCAL_QUIZZES_KEY, JSON.stringify(list));
        }
      }),
      catchError(() => {
        const local = this.readLocalQuizzes();
        return of(publishedOnly ? local.filter(q => q.published) : local);
      })
    );
  }

  saveQuiz(quiz: ExamQuiz): Observable<ExamQuiz> {
    const payload = {
      title: quiz.title,
      description: quiz.description,
      courseId: quiz.courseId,
      sourceFilename: quiz.sourceFilename,
      durationMinutes: quiz.durationMinutes,
      published: quiz.published,
      questions: quiz.questions.map(q => ({
        questionType: q.questionType,
        prompt: q.prompt,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        points: q.points,
        conceptTag: q.conceptTag
      }))
    };

    const req$ = quiz.id && quiz.id < 1_000_000_000
      ? this.http.put<any>(`${this.base}/${quiz.id}`, payload)
      : this.http.post<any>(this.base, payload);

    return req$.pipe(
      map(res => this.normalizeApiQuiz(res)),
      tap(saved => this.upsertLocalQuiz(saved)),
      catchError(() => {
        const localSaved = { ...quiz, id: quiz.id || Date.now(), createdAt: quiz.createdAt || new Date().toISOString() };
        this.upsertLocalQuiz(localSaved);
        return of(localSaved);
      })
    );
  }

  publishQuiz(quiz: ExamQuiz, published = true): Observable<ExamQuiz> {
    return this.http.patch<any>(`${this.base}/${quiz.id}/publish`, { published }).pipe(
      map(res => this.normalizeApiQuiz(res)),
      tap(updated => this.upsertLocalQuiz(updated)),
      catchError(() => {
        const updated = { ...quiz, published };
        this.upsertLocalQuiz(updated);
        return of(updated);
      })
    );
  }

  deleteQuiz(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`).pipe(
      tap(() => this.removeLocalQuiz(id)),
      catchError(() => {
        this.removeLocalQuiz(id);
        return of(void 0);
      })
    );
  }

  submitQuiz(quiz: ExamQuiz, answers: Record<number, string>, studentId?: number): Observable<QuizEvaluationResult> {
    return this.http.post<QuizEvaluationResult>(`${this.base}/${quiz.id}/submit`, { studentId, answers }).pipe(
      tap(res => this.saveLocalResult({ ...res, submittedAt: new Date().toISOString() })),
      catchError(() => {
        const localRes = this.evaluateLocally(quiz, answers);
        this.saveLocalResult(localRes);
        return of(localRes);
      })
    );
  }

  getLocalResults(): QuizEvaluationResult[] {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_RESULTS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  private evaluateLocally(quiz: ExamQuiz, answers: Record<number, string>): QuizEvaluationResult {
    let score = 0;
    let maxScore = 0;
    const weakConcepts = new Set<string>();
    const corrections: QuestionCorrection[] = [];

    for (const q of quiz.questions) {
      const pts = q.points || 2;
      maxScore += pts;
      const given = (answers[q.id] || '').trim();
      const expected = (q.correctAnswer || '').trim();

      let correct = false;
      if (q.questionType === 'SHORT_ANSWER' || q.questionType === 'EXERCISE') {
        correct = this.evaluateTextMatch(given, expected);
      } else {
        correct = given.length > 0 && given.toLowerCase() === expected.toLowerCase();
      }

      if (correct) {
        score += pts;
      } else if (q.conceptTag) {
        weakConcepts.add(q.conceptTag);
      }

      corrections.push({
        questionId: q.id,
        questionType: q.questionType,
        prompt: q.prompt,
        givenAnswer: given,
        correctAnswer: expected,
        correct,
        pointsEarned: correct ? pts : 0,
        maxPoints: pts,
        explanation: q.explanation,
        conceptTag: q.conceptTag
      });
    }

    const scoreOn20 = maxScore > 0 ? Math.round((score / maxScore) * 2000) / 100 : 0;
    const recommendations: string[] = [];
    if (weakConcepts.size === 0) {
      recommendations.push('Excellente maîtrise du cours ! Vous pouvez approfondir avec les exercices avancés ou devenir tuteur.');
    } else {
      weakConcepts.forEach(c => recommendations.push(`Revoir la notion « ${c} » dans le support de cours PDF et refaire les exercices associés.`));
      if (scoreOn20 < 10) {
        recommendations.push('Score inférieur à 10/20 : nous vous recommandons de réserver une séance de tutorat ou un rendez-vous enseignant.');
      }
    }

    return {
      quizId: quiz.id,
      quizTitle: quiz.title,
      score,
      maxScore,
      scoreOn20,
      corrections,
      recommendations,
      submittedAt: new Date().toISOString()
    };
  }

  private evaluateTextMatch(given: string, expected: string): boolean {
    if (!given || !expected) return false;
    const g = given.toLowerCase();
    const tokens = expected.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(t => t.length >= 4);
    if (tokens.length === 0) return g.includes(expected.toLowerCase());
    const hits = tokens.filter(t => g.includes(t)).length;
    return hits >= Math.max(1, Math.ceil(tokens.length * 0.35));
  }

  private normalizeApiQuiz(raw: any): ExamQuiz {
    return {
      id: raw.id,
      title: raw.title,
      description: raw.description || '',
      courseId: raw.course?.id ?? raw.courseId,
      courseCode: raw.course?.code ?? raw.courseCode,
      courseTitle: raw.course?.title ?? raw.courseTitle,
      sourceFilename: raw.sourceFilename,
      durationMinutes: raw.durationMinutes || 30,
      published: !!raw.published,
      createdAt: raw.createdAt || new Date().toISOString(),
      questions: (raw.questions || []).map((q: any) => ({
        id: q.id,
        questionType: q.questionType,
        prompt: q.prompt,
        options: Array.isArray(q.options) ? q.options : this.safeParseJson(q.optionsJson, []),
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || '',
        points: q.points || 2,
        conceptTag: q.conceptTag || 'Général'
      }))
    };
  }

  private safeParseJson<T>(str: string | null | undefined, fallback: T): T {
    if (!str) return fallback;
    try { return JSON.parse(str); } catch { return fallback; }
  }

  private readLocalQuizzes(): ExamQuiz[] {
    try {
      const raw = localStorage.getItem(LOCAL_QUIZZES_KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    const seed = this.defaultSeedQuizzes();
    localStorage.setItem(LOCAL_QUIZZES_KEY, JSON.stringify(seed));
    return seed;
  }

  private upsertLocalQuiz(quiz: ExamQuiz): void {
    const list = this.readLocalQuizzes();
    const idx = list.findIndex(q => q.id === quiz.id);
    if (idx >= 0) list[idx] = quiz;
    else list.unshift(quiz);
    localStorage.setItem(LOCAL_QUIZZES_KEY, JSON.stringify(list));
  }

  private removeLocalQuiz(id: number): void {
    const list = this.readLocalQuizzes().filter(q => q.id !== id);
    localStorage.setItem(LOCAL_QUIZZES_KEY, JSON.stringify(list));
  }

  private saveLocalResult(res: QuizEvaluationResult): void {
    const list = this.getLocalResults();
    list.unshift(res);
    localStorage.setItem(LOCAL_RESULTS_KEY, JSON.stringify(list.slice(0, 20)));
  }

  private defaultSeedQuizzes(): ExamQuiz[] {
    return [
      {
        id: 1001,
        title: 'Évaluation SOA-301 : XML, SOAP, WSDL & REST',
        description: 'Quiz généré depuis le support de cours Architecture SOA & Services Web.',
        courseCode: 'SOA-301',
        courseTitle: 'Architecture SOA et Services Web',
        sourceFilename: 'Cours_Architecture_SOA_Chapitre1.pdf',
        durationMinutes: 20,
        published: true,
        createdAt: new Date().toISOString(),
        questions: [
          {
            id: 10011,
            questionType: 'MCQ',
            prompt: 'Quel document XML décrit formellement les opérations, messages et points d\'accès d\'un service SOAP ?',
            options: ['Le contrat WSDL', 'La feuille CSS', 'Le fichier package.json', 'Le manifeste SQL'],
            correctAnswer: 'Le contrat WSDL',
            explanation: 'WSDL (Web Services Description Language) décrit l\'interface publique d\'un service SOAP (portType, binding, service).',
            points: 2,
            conceptTag: 'WSDL & Contrats SOAP'
          },
          {
            id: 10012,
            questionType: 'TRUE_FALSE',
            prompt: 'Vrai ou Faux : Un schéma XSD permet de valider la structure et les types de données d\'un document XML.',
            options: ['Vrai', 'Faux'],
            correctAnswer: 'Vrai',
            explanation: 'XSD (XML Schema Definition) définit les éléments, attributs, cardinalités et types autorisés dans un XML.',
            points: 1,
            conceptTag: 'Validation XML / XSD'
          },
          {
            id: 10013,
            questionType: 'SHORT_ANSWER',
            prompt: 'Citez le rôle principal de l\'architecture REST par rapport aux méthodes HTTP.',
            options: [],
            correctAnswer: 'REST expose des ressources identifiées par des URI et manipulées via les verbes HTTP GET, POST, PUT, DELETE.',
            explanation: 'REST s\'appuie sur les ressources (URI), les verbes HTTP standards (GET, POST, PUT, PATCH, DELETE) et l\'absence d\'état (stateless).',
            points: 3,
            conceptTag: 'Services REST / JAX-RS'
          },
          {
            id: 10014,
            questionType: 'EXERCISE',
            prompt: 'Exercice : Proposez la structure d\'une requête XPath permettant d\'extraire tous les étudiants ayant une moyenne >= 14 dans academic-record.xml.',
            options: [],
            correctAnswer: '//student[overallAverage >= 14]/fullName',
            explanation: 'Proposition de correction : Utiliser un prédicat XPath filtrant sur la valeur numérique de la moyenne : //student[overallAverage >= 14]/fullName.',
            points: 4,
            conceptTag: 'Requêtes XPath'
          }
        ]
      }
    ];
  }
}
