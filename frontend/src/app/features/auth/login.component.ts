import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-panel">
        <div class="auth-brand">
          <a routerLink="/" class="brand-link">
            <span class="brand-mark">U</span>
            <span>Uni<strong>Smart</strong></span>
          </a>
          <p class="subtitle">Accès sécurisé RBAC à votre espace universitaire</p>
        </div>

        <div class="tabs">
          <button type="button" [class.active]="mode() === 'login'" (click)="mode.set('login')">Connexion</button>
          <button type="button" [class.active]="mode() === 'register'" (click)="mode.set('register')">Inscription Étudiant</button>
          <button type="button" [class.active]="mode() === 'forgot'" (click)="mode.set('forgot')">Mot de passe oublié</button>
        </div>

        @if (errorMsg()) {
          <div class="alert-error">{{ errorMsg() }}</div>
        }

        @if (mode() === 'login') {
          <form (ngSubmit)="submitLogin()">
            <div class="form-group">
              <label for="email">Adresse e-mail universitaire</label>
              <input id="email" class="form-control" type="email" [(ngModel)]="email" name="email" required placeholder="exemple@unismart.edu">
            </div>

            <div class="form-group">
              <label for="password">Mot de passe</label>
              <div class="pw-wrap">
                <input id="password" class="form-control" [type]="showPassword() ? 'text' : 'password'"
                       [(ngModel)]="password" name="password" required placeholder="••••••••">
                <button type="button" class="pw-toggle" (click)="showPassword.set(!showPassword())">
                  {{ showPassword() ? 'Masquer' : 'Afficher' }}
                </button>
              </div>
            </div>

            <div class="login-options">
              <label class="checkbox-label">
                <input type="checkbox" [(ngModel)]="rememberMe" name="rememberMe"> Se souvenir de moi
              </label>
              <button type="button" class="link-btn" (click)="mode.set('forgot')">Mot de passe oublié ?</button>
            </div>

            <button class="btn btn-primary full-btn" type="submit" [disabled]="loading()">
              @if (loading()) { <span class="spinner"></span> }
              Se connecter
            </button>
          </form>

          <div class="demo-box">
            <span>Comptes de démonstration (mot de passe : <code>UniSmart2026!</code>) :</span>
            <div class="demo-pills">
              <button type="button" class="btn btn-outline btn-sm" (click)="fillDemo('admin@unismart.edu')">Admin</button>
              <button type="button" class="btn btn-outline btn-sm" (click)="fillDemo('prof.mansouri@unismart.edu')">Enseignant</button>
              <button type="button" class="btn btn-outline btn-sm" (click)="fillDemo('omar.tazi@unismart.edu')">Étudiant (Omar)</button>
              <button type="button" class="btn btn-outline btn-sm" (click)="fillDemo('lina.alami@unismart.edu')">Tutrice (Lina)</button>
              <button type="button" class="btn btn-outline btn-sm" (click)="fillDemo('staff@unismart.edu')">Admin Staff</button>
            </div>
          </div>
        }

        @if (mode() === 'register') {
          <form (ngSubmit)="submitRegister()">
            <div class="grid-2-tight">
              <div class="form-group">
                <label>Prénom</label>
                <input class="form-control" [(ngModel)]="regFirstName" name="regFirstName" required>
              </div>
              <div class="form-group">
                <label>Nom</label>
                <input class="form-control" [(ngModel)]="regLastName" name="regLastName" required>
              </div>
            </div>
            <div class="form-group">
              <label>E-mail</label>
              <input class="form-control" type="email" [(ngModel)]="regEmail" name="regEmail" required>
            </div>
            <div class="form-group">
              <label>Classe</label>
              <select class="form-control" [(ngModel)]="regClassId" name="regClassId">
                @for (c of classes(); track c.id) {
                  <option [value]="c.id">{{ c.code }} — {{ c.name }}</option>
                }
              </select>
            </div>
            <div class="form-group">
              <label>Mot de passe (min. 6 caractères)</label>
              <input class="form-control" type="password" [(ngModel)]="regPassword" name="regPassword" required minlength="6">
            </div>
            <button class="btn btn-primary full-btn" type="submit" [disabled]="loading()">Créer mon compte étudiant</button>
          </form>
        }

        @if (mode() === 'forgot') {
          <form (ngSubmit)="submitForgot()">
            <div class="form-group">
              <label>E-mail du compte</label>
              <input class="form-control" type="email" [(ngModel)]="forgotEmail" name="forgotEmail" required>
            </div>
            <button class="btn btn-navy full-btn" type="submit" [disabled]="loading()">Générer un jeton de réinitialisation</button>
          </form>

          @if (resetTokenGenerated()) {
            <div class="reset-box">
              <p>Jeton généré (valide 30 min) : <code>{{ resetTokenGenerated() }}</code></p>
              <div class="form-group">
                <label>Nouveau mot de passe</label>
                <input class="form-control" type="password" [(ngModel)]="newPassword" name="newPassword">
              </div>
              <button type="button" class="btn btn-success full-btn" (click)="submitReset()">Confirmer le nouveau mot de passe</button>
            </div>
          }
        }
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh; display: grid; place-items: center; padding: 1.5rem;
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #1d4ed8 100%);
    }
    .auth-panel {
      width: 100%; max-width: 470px; background: #fff; border-radius: 16px;
      padding: 2rem; box-shadow: 0 24px 48px rgba(0, 0, 0, 0.28);
    }
    .auth-brand { text-align: center; margin-bottom: 1.5rem; }
    .brand-link { display: inline-flex; align-items: center; gap: 0.55rem; font-size: 1.35rem; color: var(--navy-900); font-weight: 800; }
    .brand-link strong { color: var(--blue-600); }
    .brand-mark { width: 34px; height: 34px; border-radius: 9px; background: var(--navy-900); color: #fff; display: grid; place-items: center; }
    .subtitle { margin: 0.35rem 0 0; color: var(--text-muted); font-size: 0.875rem; }

    .tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.35rem; background: var(--bg-muted); padding: 0.3rem; border-radius: 10px; margin-bottom: 1.25rem; }
    .tabs button {
      border: none; background: transparent; padding: 0.5rem 0.4rem; border-radius: 8px;
      font-size: 0.78rem; font-weight: 600; color: var(--text-muted); cursor: pointer;
    }
    .tabs button.active { background: #fff; color: var(--navy-900); box-shadow: var(--shadow-sm); }

    .alert-error {
      background: var(--danger-bg); color: #991b1b; padding: 0.75rem 0.9rem;
      border-radius: 8px; font-size: 0.85rem; margin-bottom: 1rem; font-weight: 500;
    }
    .pw-wrap { position: relative; display: flex; align-items: center; }
    .pw-wrap .form-control { padding-right: 4.8rem; }
    .pw-toggle {
      position: absolute; right: 0.6rem; border: none; background: transparent;
      color: var(--blue-600); font-size: 0.78rem; font-weight: 600; cursor: pointer;
    }
    .login-options { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.15rem; font-size: 0.84rem; }
    .checkbox-label { display: flex; align-items: center; gap: 0.4rem; cursor: pointer; color: var(--navy-700); }
    .link-btn { border: none; background: none; color: var(--blue-600); font-weight: 600; cursor: pointer; font-size: 0.84rem; }
    .full-btn { width: 100%; }
    .grid-2-tight { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }

    .demo-box { margin-top: 1.4rem; padding-top: 1rem; border-top: 1px solid var(--border); font-size: 0.8rem; color: var(--text-muted); }
    .demo-pills { display: flex; flex-wrap: wrap; gap: 0.45rem; margin-top: 0.6rem; }
    .reset-box { margin-top: 1rem; padding: 1rem; background: var(--bg); border-radius: 10px; border: 1px solid var(--border); font-size: 0.84rem; }
  `]
})
export class LoginComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(ToastService);

  readonly mode = signal<'login' | 'register' | 'forgot'>('login');
  readonly showPassword = signal(false);
  readonly loading = signal(false);
  readonly errorMsg = signal('');
  readonly classes = signal<any[]>([]);
  readonly resetTokenGenerated = signal('');

  email = '';
  password = '';
  rememberMe = true;

  regFirstName = '';
  regLastName = '';
  regEmail = '';
  regPassword = '';
  regClassId = 1;

  forgotEmail = '';
  newPassword = '';

  ngOnInit(): void {
    if (this.auth.isAuthenticated()) {
      this.auth.redirectToDashboard();
      return;
    }
    this.api.listClasses().subscribe({ next: list => this.classes.set(list), error: () => {} });
  }

  fillDemo(demoEmail: string): void {
    this.email = demoEmail;
    this.password = 'UniSmart2026!';
    this.errorMsg.set('');
  }

  submitLogin(): void {
    if (!this.email || !this.password) {
      this.errorMsg.set('Veuillez saisir votre adresse e-mail et votre mot de passe.');
      return;
    }
    this.loading.set(true);
    this.errorMsg.set('');
    this.auth.login(this.email, this.password, this.rememberMe).subscribe({
      next: res => {
        this.loading.set(false);
        this.toast.success(`Bienvenue, ${res.fullName}`);
        this.auth.redirectToDashboard();
      },
      error: err => {
        this.loading.set(false);
        this.errorMsg.set(err.error?.message || 'Connexion impossible. Vérifiez que le backend Tomcat 10 est démarré.');
      }
    });
  }

  submitRegister(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    this.auth.register({
      firstName: this.regFirstName,
      lastName: this.regLastName,
      email: this.regEmail,
      password: this.regPassword,
      classId: Number(this.regClassId)
    }).subscribe({
      next: () => {
        this.loading.set(false);
        this.toast.success('Compte étudiant créé avec succès.');
        this.auth.redirectToDashboard();
      },
      error: err => {
        this.loading.set(false);
        this.errorMsg.set(err.error?.message || 'Erreur lors de l’inscription.');
      }
    });
  }

  submitForgot(): void {
    this.loading.set(true);
    this.errorMsg.set('');
    this.auth.forgotPassword(this.forgotEmail).subscribe({
      next: res => {
        this.loading.set(false);
        this.resetTokenGenerated.set(res.resetToken);
        this.toast.success(res.message);
      },
      error: err => {
        this.loading.set(false);
        this.errorMsg.set(err.error?.message || 'Adresse introuvable.');
      }
    });
  }

  submitReset(): void {
    this.auth.resetPassword(this.resetTokenGenerated(), this.newPassword).subscribe({
      next: res => {
        this.toast.success(res.message);
        this.resetTokenGenerated.set('');
        this.mode.set('login');
      },
      error: err => this.errorMsg.set(err.error?.message || 'Impossible de réinitialiser.')
    });
  }
}
