import { Injectable, signal } from '@angular/core';
import { ToastMessage } from '../models/unismart.models';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<ToastMessage[]>([]);
  private seq = 1;

  show(text: string, type: ToastMessage['type'] = 'info'): void {
    const id = this.seq++;
    this.toasts.update(list => [...list, { id, type, text }]);
    setTimeout(() => this.dismiss(id), 4500);
  }

  success(text: string): void { this.show(text, 'success'); }
  error(text: string): void { this.show(text, 'error'); }
  warning(text: string): void { this.show(text, 'warning'); }

  dismiss(id: number): void {
    this.toasts.update(list => list.filter(t => t.id !== id));
  }
}
