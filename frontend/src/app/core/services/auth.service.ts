import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthSession, RoleName } from '../models/unismart.models';

const STORAGE_KEY = 'unismart_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly sessionSig = signal<AuthSession | null>(this.loadSession());

  readonly session = this.sessionSig.asReadonly();
  readonly isAuthenticated = computed(() => !!this.sessionSig()?.token);
  readonly primaryRole = computed(() => this.sessionSig()?.primaryRole ?? null);

  constructor(private http: HttpClient, private router: Router) {}

  login(email: string, password: string, rememberMe: boolean): Observable<AuthSession> {
    return this.http.post<AuthSession>(`${environment.apiUrl}/auth/login`, {
      email, password, rememberMe
    }).pipe(tap(res => this.saveSession(res, rememberMe)));
  }

  register(payload: any): Observable<AuthSession> {
    return this.http.post<AuthSession>(`${environment.apiUrl}/auth/register`, payload)
      .pipe(tap(res => this.saveSession(res, false)));
  }

  forgotPassword(email: string): Observable<{ message: string; resetToken: string }> {
    return this.http.post<{ message: string; resetToken: string }>(`${environment.apiUrl}/auth/forgot-password`, { email });
  }

  resetPassword(token: string, newPassword: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${environment.apiUrl}/auth/reset-password`, { token, newPassword });
  }

  hasAnyRole(allowed: RoleName[]): boolean {
    const roles = this.sessionSig()?.roles ?? [];
    return allowed.some(r => roles.includes(r));
  }

  redirectToDashboard(): void {
    const role = this.primaryRole();
    switch (role) {
      case 'ADMIN': this.router.navigate(['/app/admin']); break;
      case 'TEACHER': this.router.navigate(['/app/teacher']); break;
      case 'STUDENT': this.router.navigate(['/app/student']); break;
      case 'ADMIN_STAFF': this.router.navigate(['/app/staff']); break;
      default: this.router.navigate(['/login']);
    }
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    this.sessionSig.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return this.sessionSig()?.token ?? null;
  }

  private saveSession(session: AuthSession, rememberMe: boolean): void {
    const serialized = JSON.stringify(session);
    if (rememberMe) {
      localStorage.setItem(STORAGE_KEY, serialized);
      sessionStorage.removeItem(STORAGE_KEY);
    } else {
      sessionStorage.setItem(STORAGE_KEY, serialized);
      localStorage.removeItem(STORAGE_KEY);
    }
    this.sessionSig.set(session);
  }

  private loadSession(): AuthSession | null {
    const raw = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  }
}
