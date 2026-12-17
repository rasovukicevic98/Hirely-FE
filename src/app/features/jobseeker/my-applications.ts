import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { JobApplicationApi, errorMessage } from '../../core/api';
import { JobApplication } from '../../core/models';

@Component({
  selector: 'app-my-applications',
  imports: [DatePipe, RouterLink],
  template: `
    <div class="page-header">
      <div>
        <h1>My applications</h1>
        <p class="muted">Track the status of every job you applied to.</p>
      </div>
      <a class="btn btn-primary" routerLink="/jobs">Find more jobs</a>
    </div>

    @if (loading()) {
      <div class="spinner"></div>
    } @else if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    } @else {
      <div class="card table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Job</th>
              <th>Applied</th>
              <th>Cover letter</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            @for (a of applications(); track a.id ?? $index) {
              <tr>
                <td>
                  <a [routerLink]="['/jobs', a.jobPostId]">{{ a.jobPostTitle || 'View job' }}</a>
                </td>
                <td>{{ a.submittedAt | date: 'mediumDate' }}</td>
                <td class="cover muted">{{ a.coverLetter || '—' }}</td>
                <td>
                  <span [class]="'status status-' + a.status.toLowerCase()">{{ a.status }}</span>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="4" class="empty">
                  You have not applied to any jobs yet. <a routerLink="/jobs">Browse jobs</a>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    .cover {
      max-width: 360px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `,
})
export class MyApplicationsPage {
  protected applications = signal<JobApplication[]>([]);
  protected loading = signal(true);
  protected error = signal('');

  constructor() {
    inject(JobApplicationApi)
      .mine()
      .subscribe({
        next: (list) => {
          this.applications.set(list.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)));
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(errorMessage(err, 'Your applications could not be loaded.'));
          this.loading.set(false);
        },
      });
  }
}
