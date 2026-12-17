import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DatePipe } from '@angular/common';
import { filter } from 'rxjs';
import { AuthService, isAuth0Configured } from './core/auth';
import { NotificationService } from './core/notifications';
import { ToastService } from './core/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DatePipe],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected auth = inject(AuthService);
  protected notifications = inject(NotificationService);
  protected toast = inject(ToastService);
  protected authConfigured = isAuth0Configured();
  protected menuOpen = signal(false);
  protected bellOpen = signal(false);
  protected year = new Date().getFullYear();

  constructor() {
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        this.menuOpen.set(false);
        this.bellOpen.set(false);
      });
  }

  toggleBell() {
    this.bellOpen.update((v) => !v);
    if (this.bellOpen()) this.notifications.markAllRead();
  }
}
