import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { inject } from '@angular/core';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="landing-page">
      <!-- 1. Navbar -->
      <header class="navbar">
        <div class="container nav-inner">
          <a routerLink="/" class="brand">
            <span class="brand-mark">U</span>
            <span class="brand-name">Uni<span>Smart</span></span>
          </a>
          <nav class="nav-links">
            <a href="#features">Fonctionnalités</a>
            <a href="#benefits">Acteurs</a>
            <a href="#smart">Smart Advisor & SOA</a>
            <a href="#contact">Contact</a>
          </nav>
          <div class="nav-actions">
            <a routerLink="/login" class="btn btn-primary">Se connecter</a>
          </div>
        </div>
      </header>

      <!-- 2, 3, 4, 5. Hero Section -->
      <section class="hero">
        <div class="container hero-grid">
          <div class="hero-copy">
            <span class="hero-pill">Plateforme Universitaire SOA · XML · SOAP · REST</span>
            <h1>L'intelligence académique au service de la réussite universitaire.</h1>
            <p class="hero-desc">
              UniSmart centralise le pilotage pédagogique, les démarches administratives, l'entraide par tutorat
              et la détection précoce des difficultés académiques au sein d'une architecture orientée services moderne.
            </p>
            <div class="hero-cta">
              <a routerLink="/login" class="btn btn-primary btn-lg">Se connecter</a>
              <a href="#features" class="btn btn-outline btn-lg">Découvrir la plateforme</a>
            </div>
            <div class="hero-metrics">
              <div><strong>4</strong><span>Profils RBAC sécurisés</span></div>
              <div><strong>6</strong><span>Modules intégrés</span></div>
              <div><strong>SOAP + REST</strong><span>Services interopérables</span></div>
            </div>
          </div>

          <div class="hero-preview card">
            <div class="preview-header">
              <span class="dot red"></span><span class="dot orange"></span><span class="dot green"></span>
              <span class="preview-title">Smart Academic Advisor — Aperçu temps réel</span>
            </div>
            <div class="preview-body">
              <div class="preview-stat">
                <span>Moyenne générale L3</span>
                <strong>14.85 / 20</strong>
              </div>
              <div class="preview-alert">
                <span class="badge badge-red">CRITIQUE · RULE_COMBINED_RISK</span>
                <p>Détection automatique : moyenne &lt; 10 et 4 absences non justifiées en SOA-301.</p>
                <small>Recommandation : Séance de tutorat &amp; rendez-vous Pr. Mansouri.</small>
              </div>
              <div class="preview-row">
                <span class="badge badge-green">Attestation REQ-2026-0001</span>
                <span>Générée via AcademicService SOAP</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. Fonctionnalités principales -->
      <section id="features" class="section">
        <div class="container">
          <div class="section-head">
            <h2>Une plateforme unifiée pour tout l'écosystème universitaire</h2>
            <p>Six modules métier connectés en temps réel à la base relationnelle et exposés en REST &amp; SOAP.</p>
          </div>
          <div class="features-grid">
            @for (f of features; track f.title) {
              <div class="card feature-card">
                <div class="feature-icon" aria-hidden="true">
                  @switch (f.icon) {
                    @case ('academic') {
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                    }
                    @case ('advisor') {
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/><circle cx="12" cy="12" r="3"/></svg>
                    }
                    @case ('tutoring') {
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    }
                    @case ('requests') {
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                    }
                    @case ('appointments') {
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    }
                    @case ('rooms') {
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/></svg>
                    }
                  }
                </div>
                <h3>{{ f.title }}</h3>
                <p>{{ f.desc }}</p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- 7. Avantages Étudiants & Enseignants -->
      <section id="benefits" class="section section-muted">
        <div class="container">
          <div class="section-head">
            <h2>Des bénéfices concrets pour chaque acteur</h2>
          </div>
          <div class="grid-2">
            <div class="card benefit-card">
              <span class="badge badge-blue">Espace Étudiant</span>
              <h3>Accompagnement personnalisé et zéro déplacement inutile</h3>
              <ul>
                <li>Consultation instantanée des notes, moyennes pondérées et absences.</li>
                <li>Recommandations personnalisées pour anticiper les difficultés.</li>
                <li>Mise en relation directe avec des étudiants tuteurs certifiés.</li>
                <li>Suivi en ligne des attestations, relevés et rendez-vous.</li>
              </ul>
            </div>
            <div class="card benefit-card">
              <span class="badge badge-green">Espace Enseignant &amp; Administration</span>
              <h3>Pilotage pédagogique proactif et traçabilité complète</h3>
              <ul>
                <li>Saisie fluide des évaluations et absences déclenchant l'analyse Smart Advisor.</li>
                <li>Alertes ciblées sur les étudiants nécessitant un accompagnement.</li>
                <li>Gestion des disponibilités et prise de rendez-vous sans conflit.</li>
                <li>Traitement des demandes et réservations de salles sur calendrier.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <!-- 8. Fonctionnalités intelligentes & Architecture SOA -->
      <section id="smart" class="section">
        <div class="container smart-banner">
          <div>
            <span class="badge badge-orange">Moteur de règles explicable &amp; SOA</span>
            <h2>Transparence pédagogique et interopérabilité technique</h2>
            <p>
              Contrairement aux systèmes opaques, le <strong>Smart Academic Advisor</strong> applique des règles métier
              explicites et auditables (moyennes pondérées, seuils d'absences, tendances négatives). L'ensemble est
              soutenu par un service SOAP <code>AcademicService</code> (WSDL/JAXB), des API REST Jersey et une validation XML/XSD/XPath.
            </p>
          </div>
          <div class="smart-tags">
            <div class="tag-box"><strong>JAX-WS / SOAP</strong><span>WSDL, XSD &amp; SOAP Fault</span></div>
            <div class="tag-box"><strong>JAX-RS / Jersey</strong><span>API REST JSON sécurisées JWT</span></div>
            <div class="tag-box"><strong>JAXP / XPath</strong><span>Validation XSD &amp; requêtes XPath</span></div>
          </div>
        </div>
      </section>

      <!-- 9. Contact -->
      <section id="contact" class="section section-muted">
        <div class="container contact-wrap">
          <div>
            <h2>Contacter l'équipe UniSmart</h2>
            <p>Une question sur le déploiement académique, les services SOAP/REST ou l'accès à la plateforme ?</p>
            <div class="contact-info">
              <p><strong>Email :</strong> contact&#64;unismart.edu</p>
              <p><strong>Support scolarité :</strong> Bâtiment A — Campus Universitaire</p>
            </div>
          </div>
          <form class="card contact-form" (ngSubmit)="sendContact()">
            <div class="form-group">
              <label>Nom complet</label>
              <input class="form-control" [(ngModel)]="contactName" name="contactName" required placeholder="Votre nom">
            </div>
            <div class="form-group">
              <label>Adresse e-mail</label>
              <input class="form-control" type="email" [(ngModel)]="contactEmail" name="contactEmail" required placeholder="prenom.nom@unismart.edu">
            </div>
            <div class="form-group">
              <label>Message</label>
              <textarea class="form-control" rows="3" [(ngModel)]="contactMessage" name="contactMessage" required placeholder="Votre message..."></textarea>
            </div>
            <button class="btn btn-primary" type="submit" [disabled]="sent()">
              {{ sent() ? 'Message envoyé' : 'Envoyer le message' }}
            </button>
          </form>
        </div>
      </section>

      <!-- 10. Footer -->
      <footer class="footer">
        <div class="container footer-inner">
          <div>
            <strong>UniSmart</strong> — Plateforme intelligente de gestion et d'accompagnement universitaire.
          </div>
          <div>Projet Académique Architecture SOA &amp; Services Web · Java 17 · Jakarta EE 10 · Angular</div>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .container { max-width: 1180px; margin: 0 auto; padding: 0 1.25rem; }
    .navbar {
      position: sticky; top: 0; z-index: 100;
      background: rgba(255,255,255,0.92); backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--border);
    }
    .nav-inner { display: flex; align-items: center; justify-content: space-between; height: 68px; gap: 1rem; }
    .brand { display: flex; align-items: center; gap: 0.6rem; font-weight: 800; font-size: 1.2rem; color: var(--navy-900); }
    .brand-mark {
      width: 34px; height: 34px; border-radius: 9px; background: var(--navy-900); color: #fff;
      display: grid; place-items: center; font-weight: 800;
    }
    .brand-name span { color: var(--blue-600); }
    .nav-links { display: flex; gap: 1.5rem; }
    .nav-links a { color: var(--navy-700); font-weight: 500; font-size: 0.9rem; }
    .nav-links a:hover { color: var(--blue-600); }

    .hero {
      padding: 4.5rem 0 4rem;
      background: radial-gradient(circle at top right, #eff6ff 0%, #f8fafc 55%);
      border-bottom: 1px solid var(--border);
    }
    .hero-grid { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 2.5rem; align-items: center; }
    .hero-pill {
      display: inline-block; padding: 0.3rem 0.8rem; border-radius: 999px;
      background: var(--blue-100); color: #1e40af; font-size: 0.78rem; font-weight: 700; margin-bottom: 1rem;
    }
    .hero h1 { font-size: clamp(2rem, 4vw, 3rem); line-height: 1.14; margin-bottom: 1rem; }
    .hero-desc { color: var(--text-muted); font-size: 1.05rem; margin-bottom: 1.75rem; max-width: 560px; }
    .hero-cta { display: flex; gap: 0.85rem; flex-wrap: wrap; margin-bottom: 2rem; }
    .btn-lg { padding: 0.8rem 1.45rem; font-size: 0.95rem; }
    .hero-metrics { display: flex; gap: 2rem; flex-wrap: wrap; padding-top: 1.25rem; border-top: 1px solid var(--border); }
    .hero-metrics strong { display: block; font-size: 1.2rem; color: var(--navy-900); }
    .hero-metrics span { font-size: 0.8rem; color: var(--text-muted); }

    .hero-preview { padding: 0; overflow: hidden; box-shadow: var(--shadow-md); }
    .preview-header {
      background: var(--navy-900); color: #fff; padding: 0.75rem 1rem;
      display: flex; align-items: center; gap: 0.45rem; font-size: 0.8rem;
    }
    .dot { width: 10px; height: 10px; border-radius: 50%; }
    .dot.red { background: #ef4444; }
    .dot.orange { background: #f59e0b; }
    .dot.green { background: #22c55e; }
    .preview-title { margin-left: 0.5rem; opacity: 0.9; }
    .preview-body { padding: 1.25rem; display: flex; flex-direction: column; gap: 1rem; }
    .preview-stat { display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1rem; background: var(--bg); border-radius: 10px; }
    .preview-stat strong { font-size: 1.25rem; color: var(--blue-600); }
    .preview-alert { padding: 1rem; border-radius: 10px; border: 1px solid #fecaca; background: #fff5f5; }
    .preview-alert p { margin: 0.5rem 0 0.3rem; font-size: 0.875rem; }
    .preview-alert small { color: var(--navy-700); font-weight: 500; }
    .preview-row { display: flex; justify-content: space-between; align-items: center; font-size: 0.82rem; color: var(--text-muted); }

    .section { padding: 4rem 0; }
    .section-muted { background: var(--bg-muted); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
    .section-head { text-align: center; max-width: 660px; margin: 0 auto 2.5rem; }
    .section-head p { color: var(--text-muted); }

    .features-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 1.25rem; }
    .feature-card { transition: transform 0.18s ease, box-shadow 0.18s ease; }
    .feature-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-md); }
    .feature-icon {
      width: 42px; height: 42px; border-radius: 10px; background: var(--blue-50); color: var(--blue-600);
      display: grid; place-items: center; font-weight: 700; margin-bottom: 0.85rem; font-size: 1.15rem;
    }
    .feature-card p { color: var(--text-muted); font-size: 0.9rem; margin: 0; }

    .benefit-card ul { padding-left: 1.2rem; color: var(--navy-700); display: flex; flex-direction: column; gap: 0.55rem; }
    .benefit-card h3 { margin-top: 0.75rem; }

    .smart-banner {
      background: var(--navy-900); color: #fff; border-radius: 16px; padding: 2.5rem;
      display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 2rem; align-items: center;
    }
    .smart-banner h2 { color: #fff; margin-top: 0.75rem; }
    .smart-banner p { color: #cbd5e1; }
    .smart-tags { display: flex; flex-direction: column; gap: 0.85rem; }
    .tag-box { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14); padding: 0.9rem 1.1rem; border-radius: 10px; }
    .tag-box strong { display: block; color: #93c5fd; font-size: 0.95rem; }
    .tag-box span { font-size: 0.82rem; color: #e2e8f0; }

    .contact-wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; align-items: start; }
    .footer { background: var(--navy-950); color: #94a3b8; padding: 1.75rem 0; font-size: 0.85rem; }
    .footer strong { color: #fff; }
    .footer-inner { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 1rem; }

    @media (max-width: 900px) {
      .hero-grid, .smart-banner, .contact-wrap { grid-template-columns: 1fr; }
      .nav-links { display: none; }
    }
  `]
})
export class LandingComponent {
  private readonly toast = inject(ToastService);
  contactName = '';
  contactEmail = '';
  contactMessage = '';
  readonly sent = signal(false);

  readonly features = [
    { icon: 'academic', title: 'Gestion Académique', desc: 'Étudiants, enseignants, départements, classes, matières, notes pondérées et absences reliés en temps réel.' },
    { icon: 'advisor', title: 'Smart Academic Advisor', desc: 'Moteur de règles métier explicable détectant les risques académiques et générant des conseils ciblés.' },
    { icon: 'tutoring', title: 'Student Tutoring System', desc: 'Mise en relation entre étudiants tuteurs et apprenants, planification de séances et évaluation par étoiles.' },
    { icon: 'requests', title: 'Demandes Administratives', desc: 'Attestations, relevés et réclamations suivis pas à pas sans déplacement systématique.' },
    { icon: 'appointments', title: 'Rendez-vous sans conflit', desc: 'Publication des disponibilités enseignants/administration et réservation anti-chevauchement.' },
    { icon: 'rooms', title: 'Salles & Ressources', desc: 'Réservation des amphithéâtres, laboratoires et équipements sur interface calendrier.' }
  ];

  sendContact(): void {
    if (!this.contactName || !this.contactEmail || !this.contactMessage) {
      this.toast.warning('Veuillez renseigner tous les champs du formulaire.');
      return;
    }
    this.sent.set(true);
    this.toast.success('Votre message a bien été transmis à l’équipe UniSmart.');
    this.contactName = '';
    this.contactEmail = '';
    this.contactMessage = '';
  }
}
