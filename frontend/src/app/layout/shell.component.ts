import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DatePipe } from '@angular/common';
import { AuthService } from '../core/services/auth.service';
import { ApiService } from '../core/services/api.service';
import { FrLabelPipe } from '../core/pipes/label.pipe';
import { RoleName } from '../core/models/unismart.models';

type NavIcon = 'dashboard' | 'academic' | 'advisor' | 'tutoring' | 'requests' | 'appointments' | 'rooms' | 'exams' | 'soa';

interface NavItem {
  label: string;
  route: string;
  icon: NavIcon;
  roles: RoleName[];
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DatePipe, FrLabelPipe],
  template: `
    <div class="app-shell">
      @if (mobileMenu()) {
        <div class="mobile-backdrop" (click)="mobileMenu.set(false)"></div>
      }

      <aside class="sidebar" [class.open]="mobileMenu()">
        <div class="sidebar-top">
          <a routerLink="/" class="brand">
            <span class="brand-mark">U</span>
            <span>Uni<strong>Smart</strong></span>
          </a>
          <span class="role-chip">{{ auth.primaryRole() | frLabel }}</span>
        </div>

        <nav class="side-nav">
          @for (item of visibleNav(); track item.route) {
            <a [routerLink]="item.route" routerLinkActive="active" (click)="mobileMenu.set(false)">
              <span class="nav-ico" aria-hidden="true">
                @switch (item.icon) {
                  @case ('dashboard') {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>
                  }
                  @case ('academic') {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                  }
                  @case ('advisor') {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/><circle cx="12" cy="12" r="3"/></svg>
                  }
                  @case ('tutoring') {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  }
                  @case ('requests') {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                  }
                  @case ('appointments') {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  }
                  @case ('rooms') {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l8-4v18"/><path d="M19 21V11l-6-4"/><path d="M9 9v.01M9 12v.01M9 15v.01"/></svg>
                  }
                  @case ('exams') {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                  }
                  @case ('soa') {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                  }
                }
              </span>
              <span>{{ item.label }}</span>
            </a>
          }
        </nav>

        <div class="sidebar-foot">
          <button type="button" class="btn btn-logout full-btn" (click)="auth.logout()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            Déconnexion
          </button>
        </div>
      </aside>

      <div class="main-col">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="burger btn btn-outline btn-sm" (click)="mobileMenu.set(!mobileMenu())">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
              Menu
            </button>
            <div class="topbar-title">Portail Universitaire Intelligent</div>
            <span class="soa-pill"><span class="pulse-dot"></span>REST &amp; SOAP</span>
          </div>

          <div class="topbar-right">
            <div class="notif-wrap">
              <button type="button" class="btn btn-outline btn-sm notif-btn" (click)="toggleNotifs()" title="Notifications">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                <span class="notif-label">Notifications</span>
                @if (unreadCount() > 0) {
                  <span class="notif-badge">{{ unreadCount() }}</span>
                }
              </button>
              @if (showNotifs()) {
                <div class="notif-panel card">
                  <div class="notif-head">
                    <strong>Notifications ({{ unreadCount() }} non lues)</strong>
                    <div class="row-actions">
                      @if (unreadCount() > 0) {
                        <button type="button" class="btn btn-sm btn-outline" (click)="markAllRead()">Tout lire</button>
                      }
                      <button type="button" class="btn btn-sm btn-outline" (click)="showNotifs.set(false)">Fermer</button>
                    </div>
                  </div>
                  @if (notifications().length === 0) {
                    <p class="empty-state" style="padding:1.5rem 0.5rem;">Aucune notification.</p>
                  } @else {
                    <div class="notif-list">
                      @for (n of notifications(); track n.id) {
                        <div class="notif-item" [class.unread]="!n.isRead" (click)="markRead(n)">
                          <div class="notif-title">{{ n.title }}</div>
                          <div class="notif-msg">{{ n.message }}</div>
                          <small>{{ n.createdAt | date:'dd/MM HH:mm' }}</small>
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </div>

            <div class="user-chip">
              <div class="user-avatar">{{ userInitials() }}</div>
              <div class="user-pill">
                <strong>{{ auth.session()?.fullName }}</strong>
                <span>{{ auth.session()?.email }}</span>
              </div>
            </div>
          </div>
        </header>

        <main class="content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .app-shell { display: flex; min-height: 100vh; }
    .mobile-backdrop {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45); z-index: 850;
    }
    .sidebar {
      width: 268px; flex-shrink: 0; background: var(--navy-900); color: #e2e8f0;
      display: flex; flex-direction: column; padding: 1.25rem 1rem;
      border-right: 1px solid rgba(255,255,255,0.06);
    }
    .sidebar-top { padding: 0.25rem 0.5rem 1.25rem; border-bottom: 1px solid rgba(255,255,255,0.1); }
    .brand { display: flex; align-items: center; gap: 0.6rem; font-size: 1.2rem; font-weight: 800; color: #fff; text-decoration: none; }
    .brand strong { color: #60a5fa; }
    .brand-mark { width: 34px; height: 34px; border-radius: 9px; background: var(--blue-600); display: grid; place-items: center; font-weight: 800; }
    .role-chip {
      display: inline-block; margin-top: 0.65rem; font-size: 0.72rem; font-weight: 700;
      padding: 0.22rem 0.6rem; border-radius: 999px; background: rgba(59,130,246,0.2); color: #93c5fd;
    }
    .side-nav { display: flex; flex-direction: column; gap: 0.3rem; margin-top: 1.25rem; flex: 1; }
    .side-nav a {
      display: flex; align-items: center; gap: 0.7rem;
      padding: 0.68rem 0.85rem; border-radius: 9px; color: #cbd5e1; font-size: 0.875rem; font-weight: 500;
      transition: all 0.15s ease;
    }
    .nav-ico { width: 18px; height: 18px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; opacity: 0.85; }
    .nav-ico svg { width: 18px; height: 18px; }
    .side-nav a:hover { background: rgba(255,255,255,0.08); color: #fff; }
    .side-nav a.active { background: var(--blue-600); color: #fff; font-weight: 600; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35); }
    .side-nav a.active .nav-ico { opacity: 1; }
    .sidebar-foot { padding-top: 1rem; border-top: 1px solid rgba(255,255,255,0.1); }
    .full-btn { width: 100%; }
    .btn-logout {
      background: rgba(255,255,255,0.08); color: #e2e8f0; border: 1px solid rgba(255,255,255,0.14);
    }
    .btn-logout:hover { background: rgba(220, 38, 38, 0.22); border-color: rgba(248, 113, 113, 0.45); color: #fff; }

    .main-col { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .topbar {
      height: 64px; background: #fff; border-bottom: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; padding: 0 1.5rem; gap: 1rem;
      position: sticky; top: 0; z-index: 400;
    }
    .topbar-left { display: flex; align-items: center; gap: 0.85rem; }
    .topbar-title { font-weight: 600; color: var(--navy-800); font-size: 0.95rem; }
    .soa-pill {
      display: inline-flex; align-items: center; gap: 0.4rem;
      padding: 0.2rem 0.6rem; border-radius: 999px; font-size: 0.72rem; font-weight: 600;
      background: var(--success-bg); color: #166534;
    }
    .pulse-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--success); }

    .topbar-right { display: flex; align-items: center; gap: 1rem; }
    .user-chip { display: flex; align-items: center; gap: 0.65rem; }
    .user-avatar {
      width: 34px; height: 34px; border-radius: 50%; background: var(--blue-50); color: var(--blue-600);
      border: 1px solid var(--blue-100); display: grid; place-items: center; font-weight: 700; font-size: 0.8rem;
    }
    .user-pill { text-align: left; line-height: 1.25; }
    .user-pill strong { display: block; font-size: 0.85rem; color: var(--navy-900); }
    .user-pill span { font-size: 0.74rem; color: var(--text-muted); }

    .notif-wrap { position: relative; }
    .notif-badge {
      background: var(--danger); color: #fff; border-radius: 999px;
      padding: 0.05rem 0.42rem; font-size: 0.72rem;
    }
    .notif-panel {
      position: absolute; right: 0; top: 44px; width: 360px; max-height: 420px; overflow-y: auto;
      z-index: 500; box-shadow: 0 18px 36px rgba(15,23,42,0.18);
    }
    .notif-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; gap: 0.5rem; }
    .notif-item { padding: 0.65rem; border-radius: 8px; border: 1px solid var(--border); margin-bottom: 0.5rem; cursor: pointer; transition: background 0.15s; }
    .notif-item:hover { background: var(--bg); }
    .notif-item.unread { background: var(--blue-50); border-color: #bfdbfe; }
    .notif-title { font-weight: 600; font-size: 0.83rem; }
    .notif-msg { font-size: 0.8rem; color: var(--navy-700); margin: 0.2rem 0; }

    .content { padding: 1.5rem; flex: 1; }
    .burger { display: none; }

    @media (max-width: 900px) {
      .sidebar { position: fixed; inset: 0 auto 0 0; z-index: 900; transform: translateX(-100%); transition: transform 0.2s ease; }
      .sidebar.open { transform: translateX(0); }
      .burger { display: inline-flex; }
      .topbar-title, .soa-pill, .user-pill, .notif-label { display: none; }
      .notif-panel { width: 300px; right: -40px; }
    }
  `]
})
export class ShellComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);

  readonly mobileMenu = signal(false);
  readonly showNotifs = signal(false);
  readonly notifications = signal<any[]>([]);
  readonly unreadCount = computed(() => this.notifications().filter(n => !n.isRead).length);
  readonly userInitials = computed(() => {
    const name = this.auth.session()?.fullName?.trim() || 'US';
    const parts = name.split(/\s+/);
    return (parts[0]?.[0] || '') + (parts[1]?.[0] || parts[0]?.[1] || '');
  });

  private readonly navItems: NavItem[] = [
    { label: 'Tableau de bord', route: '/app/student', icon: 'dashboard', roles: ['STUDENT'] },
    { label: 'Tableau de bord', route: '/app/teacher', icon: 'dashboard', roles: ['TEACHER'] },
    { label: 'Tableau de bord', route: '/app/admin', icon: 'dashboard', roles: ['ADMIN'] },
    { label: 'Tableau de bord', route: '/app/staff', icon: 'dashboard', roles: ['ADMIN_STAFF'] },
    { label: 'Gestion Académique', route: '/app/academic', icon: 'academic', roles: ['ADMIN', 'TEACHER', 'STUDENT', 'ADMIN_STAFF'] },
    { label: 'Smart Academic Advisor', route: '/app/advisor', icon: 'advisor', roles: ['ADMIN', 'TEACHER', 'STUDENT'] },
    { label: 'Tutorat Étudiant', route: '/app/tutoring', icon: 'tutoring', roles: ['ADMIN', 'TEACHER', 'STUDENT'] },
    { label: 'Demandes Administratives', route: '/app/requests', icon: 'requests', roles: ['ADMIN', 'ADMIN_STAFF', 'STUDENT'] },
    { label: 'Rendez-vous', route: '/app/appointments', icon: 'appointments', roles: ['ADMIN', 'TEACHER', 'STUDENT', 'ADMIN_STAFF'] },
    { label: 'Salles & Calendrier', route: '/app/rooms', icon: 'rooms', roles: ['ADMIN', 'TEACHER', 'STUDENT', 'ADMIN_STAFF'] },
    { label: 'AI Exam Generator', route: '/app/exams', icon: 'exams', roles: ['ADMIN', 'TEACHER', 'STUDENT'] },
    { label: 'Console SOA / XML / XPath', route: '/app/soa-xml', icon: 'soa', roles: ['ADMIN', 'TEACHER', 'STUDENT', 'ADMIN_STAFF'] }
  ];

  readonly visibleNav = computed(() =>
    this.navItems.filter(item => this.auth.hasAnyRole(item.roles))
  );

  ngOnInit(): void {
    this.loadNotifs();
  }

  loadNotifs(): void {
    this.api.listNotifications().subscribe({ next: list => this.notifications.set(list), error: () => {} });
  }

  toggleNotifs(): void {
    this.showNotifs.set(!this.showNotifs());
    if (this.showNotifs()) this.loadNotifs();
  }

  markRead(n: any): void {
    if (n.isRead) return;
    this.api.markNotificationRead(n.id).subscribe({
      next: () => this.notifications.update(list => list.map(x => x.id === n.id ? { ...x, isRead: true } : x))
    });
  }

  markAllRead(): void {
    const unread = this.notifications().filter(n => !n.isRead);
    for (const n of unread) {
      this.markRead(n);
    }
  }
}
