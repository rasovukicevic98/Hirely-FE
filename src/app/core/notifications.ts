import { Injectable, effect, inject, signal } from '@angular/core';
import type { HubConnection } from '@microsoft/signalr';
import { apiUrl } from './api';
import { AuthService } from './auth';
import { NotificationMessage } from './models';
import { ToastService } from './toast';

export interface AppNotification extends NotificationMessage {
  read: boolean;
}

/**
 * Real-time notifications from the JobApplication service (SignalR hub /hubs/notifications):
 * - ApplicationSubmitted  -> the job seeker who applied
 * - NewApplicationForJob  -> the employer who owns the job post
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private connection?: HubConnection;
  private started = false;

  readonly items = signal<AppNotification[]>([]);

  constructor() {
    effect(() => {
      const signedIn = this.auth.ready() && this.auth.isAuthenticated();
      if (signedIn && !this.started) this.connect();
      if (!signedIn && this.started) this.disconnect();
    });
  }

  unreadCount(): number {
    return this.items().filter((n) => !n.read).length;
  }

  markAllRead() {
    this.items.update((list) => list.map((n) => ({ ...n, read: true })));
  }

  clear() {
    this.items.set([]);
  }

  private async connect() {
    this.started = true;
    // SignalR is loaded on demand to keep the initial bundle small.
    const { HubConnectionBuilder, LogLevel } = await import('@microsoft/signalr');
    this.connection = new HubConnectionBuilder()
      .withUrl(apiUrl('notificationsHub'), { accessTokenFactory: () => this.auth.getAccessToken() })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    const handler = (msg: NotificationMessage) => {
      this.items.update((list) => [{ ...msg, read: false }, ...list].slice(0, 30));
      this.toast.info(msg.message);
    };
    this.connection.on('ApplicationSubmitted', handler);
    this.connection.on('NewApplicationForJob', handler);

    try {
      await this.connection.start();
    } catch (err) {
      // Notifications are optional: the app keeps working without the hub.
      console.warn('Notifications hub is not available.', err);
    }
  }

  private async disconnect() {
    this.started = false;
    const conn = this.connection;
    this.connection = undefined;
    await conn?.stop();
  }
}
