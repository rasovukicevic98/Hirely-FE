import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { JobApplicationApi, JobPostApi, errorMessage } from '../../core/api';
import {
  APPLICATION_STATUSES,
  ApplicationStatus,
  JobApplication,
  JobPost,
} from '../../core/models';
import { ToastService } from '../../core/toast';

@Component({
  selector: 'app-job-applications',
  imports: [DatePipe, FormsModule, RouterLink],
  template: `
    <a [routerLink]="['/jobs', id()]" class="small">← Back to job</a>
    <div class="page-header mt">
      <div>
        <h1>Applicants</h1>
        <p class="muted">{{ job()?.title }} · {{ job()?.companyName }}</p>
      </div>
      <div class="row">
        @for (s of filters; track s) {
          <button
            class="chip chip-toggle"
            [class.selected]="filter() === s"
            (click)="filter.set(s)"
          >
            {{ s }} ({{ count(s) }})
          </button>
        }
      </div>
    </div>

    @if (loading()) {
      <div class="spinner"></div>
    } @else if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    } @else {
      <div class="stack">
        @for (a of visible(); track a.id) {
          <div class="card applicant">
            <div class="row between">
              <div>
                <strong>{{ a.email || 'Unknown candidate' }}</strong>
                <div class="muted small">Applied {{ a.submittedAt | date: 'medium' }}</div>
              </div>
              <span [class]="'status status-' + a.status.toLowerCase()">{{ a.status }}</span>
            </div>
            @if (a.coverLetter) {
              <p class="cover">{{ a.coverLetter }}</p>
            } @else {
              <p class="muted small">No cover letter.</p>
            }
            <div class="row">
              <button class="btn btn-ghost btn-sm" (click)="openCv(a)">View CV</button>
              @if (a.status === 'Pending') {
                <button class="btn btn-success btn-sm" (click)="decide(a, 'Accepted')">
                  Accept
                </button>
                <button class="btn btn-danger btn-sm" (click)="decide(a, 'Rejected')">
                  Reject
                </button>
              } @else {
                <button class="btn btn-ghost btn-sm" (click)="decide(a, 'Pending')">
                  Move back to pending
                </button>
              }
            </div>
          </div>
        } @empty {
          <div class="card empty">
            No applications{{ filter() === 'All' ? '' : ' with this status' }} yet.
          </div>
        }
      </div>
    }

    @if (deciding(); as d) {
      <div class="modal-backdrop" (click)="deciding.set(null)">
        <form
          class="card modal stack"
          (click)="$event.stopPropagation()"
          (ngSubmit)="confirmDecision()"
        >
          <h2>
            {{
              d.status === 'Accepted' ? 'Accept' : d.status === 'Rejected' ? 'Reject' : 'Update'
            }}
            application
          </h2>
          <p class="muted">
            The candidate ({{ d.application.email }}) receives this message by email.
          </p>
          <div class="field">
            <label for="msg">Message</label>
            <textarea
              id="msg"
              class="input"
              name="message"
              [(ngModel)]="message"
              required
            ></textarea>
          </div>
          <div class="row">
            <button class="btn btn-primary" type="submit" [disabled]="saving() || !message.trim()">
              {{ saving() ? 'Saving…' : 'Confirm' }}
            </button>
            <button class="btn btn-ghost" type="button" (click)="deciding.set(null)">Cancel</button>
          </div>
        </form>
      </div>
    }
  `,
  styles: `
    .mt {
      margin-top: 1rem;
    }
    .applicant {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .cover {
      white-space: pre-line;
      background: #f8f9fc;
      border-radius: 8px;
      padding: 0.75rem;
      margin: 0;
    }
  `,
})
export class JobApplicationsPage {
  id = input.required<string>();

  private jobs = inject(JobPostApi);
  private applicationsApi = inject(JobApplicationApi);
  private toast = inject(ToastService);

  protected filters: ('All' | ApplicationStatus)[] = ['All', ...APPLICATION_STATUSES];
  protected filter = signal<'All' | ApplicationStatus>('All');
  protected job = signal<JobPost | null>(null);
  protected applications = signal<JobApplication[]>([]);
  protected loading = signal(true);
  protected error = signal('');
  protected saving = signal(false);
  protected deciding = signal<{ application: JobApplication; status: ApplicationStatus } | null>(
    null,
  );
  protected message = '';

  protected visible = computed(() =>
    this.filter() === 'All'
      ? this.applications()
      : this.applications().filter((a) => a.status === this.filter()),
  );

  constructor() {
    effect(() => this.load(this.id()));
  }

  count(status: 'All' | ApplicationStatus) {
    return status === 'All'
      ? this.applications().length
      : this.applications().filter((a) => a.status === status).length;
  }

  private load(id: string) {
    this.loading.set(true);
    this.jobs.get(id).subscribe({ next: (j) => this.job.set(j), error: () => {} });
    this.jobs.applications(id).subscribe({
      next: (list) => {
        this.applications.set(list.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Applications could not be loaded.'));
        this.loading.set(false);
      },
    });
  }

  decide(application: JobApplication, status: ApplicationStatus) {
    const title = this.job()?.title ?? 'the position';
    this.message =
      status === 'Accepted'
        ? `Congratulations! We would like to move forward with your application for ${title}. We will contact you soon about next steps.`
        : status === 'Rejected'
          ? `Thank you for applying for ${title}. Unfortunately, we have decided to continue with other candidates.`
          : `Your application for ${title} is being reviewed again.`;
    this.deciding.set({ application, status });
  }

  confirmDecision() {
    const d = this.deciding();
    if (!d) return;
    this.saving.set(true);
    this.applicationsApi.updateStatus(d.application.id, d.status, this.message.trim()).subscribe({
      next: () => {
        this.saving.set(false);
        this.deciding.set(null);
        this.applications.update((list) =>
          list.map((a) => (a.id === d.application.id ? { ...a, status: d.status } : a)),
        );
        this.toast.success(`Application marked as ${d.status.toLowerCase()}.`);
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(errorMessage(err, 'The status could not be updated.'));
      },
    });
  }

  openCv(a: JobApplication) {
    this.applicationsApi.get(a.id).subscribe({
      next: (full) => {
        if (full.resumeUrl) window.open(full.resumeUrl, '_blank', 'noopener');
        else this.toast.info('This candidate has not uploaded a CV.');
      },
      error: (err) => this.toast.error(errorMessage(err, 'The CV could not be opened.')),
    });
  }
}
