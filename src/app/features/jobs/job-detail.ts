import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth';
import {
  CompanyApi,
  JobApplicationApi,
  JobPostApi,
  TechnologyApi,
  errorMessage,
} from '../../core/api';
import { JobApplication, JobPost, Technology } from '../../core/models';
import { ToastService } from '../../core/toast';

@Component({
  selector: 'app-job-detail',
  imports: [DatePipe, FormsModule, RouterLink],
  template: `
    <a routerLink="/jobs" class="small">← Back to jobs</a>

    @if (loading()) {
      <div class="spinner"></div>
    } @else if (error()) {
      <div class="alert alert-error mt">{{ error() }}</div>
    } @else if (job(); as job) {
      <div class="layout mt">
        <article class="card stack">
          <div>
            <div class="row between">
              <h1>{{ job.title }}</h1>
              <span
                class="status"
                [class]="job.isActive ? 'status status-active' : 'status status-inactive'"
              >
                {{ job.isActive ? 'Active' : 'Inactive' }}
              </span>
            </div>
            <div class="muted">
              <a [routerLink]="['/companies', job.companyId]">{{ job.companyName }}</a> ·
              {{ job.location }}
            </div>
          </div>

          <div class="row">
            <span class="chip chip-primary">{{ job.seniority }}</span>
            <span class="chip">{{ job.workModel }}</span>
            @if (job.coverLetter) {
              <span class="chip">Cover letter required</span>
            }
          </div>

          <div>
            <h3>Description</h3>
            <p class="description">{{ job.description }}</p>
          </div>

          @if (techNames().length) {
            <div>
              <h3>Technologies</h3>
              <div class="row">
                @for (t of techNames(); track t) {
                  <span class="chip">{{ t }}</span>
                }
              </div>
            </div>
          }
        </article>

        <aside class="stack">
          <div class="card stack">
            <div>
              <div class="muted small">Apply until</div>
              <strong>{{
                job.validUntil ? (job.validUntil | date: 'longDate') : 'Open until filled'
              }}</strong>
            </div>

            @if (canManage()) {
              <a class="btn btn-primary" [routerLink]="['/jobs', job.id, 'applications']"
                >View applicants</a
              >
              <a class="btn btn-ghost" [routerLink]="['/jobs', job.id, 'edit']">Edit job</a>
              @if (job.isActive) {
                <button class="btn btn-danger" [disabled]="busy()" (click)="deactivate()">
                  Deactivate
                </button>
              } @else {
                <button class="btn btn-success" [disabled]="busy()" (click)="reactivate()">
                  Reactivate
                </button>
              }
            } @else if (!auth.isAuthenticated()) {
              <p class="muted small">Log in as a job seeker to apply.</p>
              <button class="btn btn-primary" (click)="auth.login()">Log in to apply</button>
            } @else if (auth.isJobSeeker()) {
              @if (existing(); as app) {
                <div class="alert alert-info">
                  You applied on {{ app.submittedAt | date: 'mediumDate' }}. Status:
                  <strong>{{ app.status }}</strong>
                </div>
                <a class="btn btn-ghost" routerLink="/my-applications">My applications</a>
              } @else if (!job.isActive || expired()) {
                <div class="alert alert-error">This job is no longer accepting applications.</div>
              } @else {
                <form class="stack" (ngSubmit)="apply()">
                  <div class="field">
                    <label for="cl">Cover letter {{ job.coverLetter ? '' : '(optional)' }}</label>
                    <textarea
                      id="cl"
                      class="input"
                      name="coverLetter"
                      [(ngModel)]="coverLetter"
                      [required]="job.coverLetter"
                      placeholder="Tell the employer why you are a great fit…"
                    ></textarea>
                  </div>
                  <p class="muted small">
                    Your CV from your <a routerLink="/profile">profile</a> is attached to the
                    application.
                  </p>
                  <button
                    class="btn btn-primary"
                    type="submit"
                    [disabled]="busy() || (job.coverLetter && !coverLetter.trim())"
                  >
                    {{ busy() ? 'Sending…' : 'Apply now' }}
                  </button>
                </form>
              }
            } @else {
              <p class="muted small">Only job seekers can apply to jobs.</p>
            }
          </div>
        </aside>
      </div>
    }
  `,
  styles: `
    .mt {
      margin-top: 1rem;
    }
    .layout {
      display: grid;
      grid-template-columns: 1fr 320px;
      gap: 1.5rem;
      align-items: start;
    }
    .description {
      white-space: pre-line;
    }
    @media (max-width: 860px) {
      .layout {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class JobDetailPage {
  id = input.required<string>();

  protected auth = inject(AuthService);
  private jobs = inject(JobPostApi);
  private applications = inject(JobApplicationApi);
  private companies = inject(CompanyApi);
  private toast = inject(ToastService);
  private router = inject(Router);

  protected job = signal<JobPost | null>(null);
  protected technologies = signal<Technology[]>([]);
  protected existing = signal<JobApplication | null>(null);
  protected loading = signal(true);
  protected busy = signal(false);
  protected error = signal('');
  protected coverLetter = '';

  protected techNames = computed(() => {
    const byId = new Map(this.technologies().map((t) => [t.id, t.name]));
    return (this.job()?.requiredTechnologies ?? [])
      .map((id) => byId.get(id))
      .filter((n): n is string => !!n);
  });

  /** Ids of the companies the logged-in employer owns (the API does not return a job's owner). */
  private myCompanyIds = signal<string[]>([]);

  protected canManage = computed(() => {
    const job = this.job();
    if (!job || !this.auth.isAuthenticated()) return false;
    return (
      this.auth.isAdmin() ||
      this.myCompanyIds().includes(job.companyId) ||
      job.userId === this.auth.userId()
    );
  });

  protected expired = computed(() => {
    const until = this.job()?.validUntil;
    return !!until && new Date(until).getTime() < Date.now();
  });

  constructor() {
    inject(TechnologyApi)
      .all()
      .subscribe({ next: (t) => this.technologies.set(t), error: () => {} });

    effect(() => this.load(this.id()));

    effect(() => {
      if (!this.auth.ready() || !this.auth.isEmployer()) return;
      this.companies.mine().subscribe({
        next: (list) => this.myCompanyIds.set((list ?? []).map((c) => c.id)),
        error: () => {},
      });
    });

    // Once we know the user is a job seeker, check whether they already applied.
    effect(() => {
      const job = this.job();
      if (!job || !this.auth.ready() || !this.auth.isJobSeeker()) return;
      this.applications.mine().subscribe({
        next: (list) => this.existing.set(list.find((a) => a.jobPostId === job.id) ?? null),
        error: () => {},
      });
    });
  }

  private load(id: string) {
    this.loading.set(true);
    this.jobs.get(id).subscribe({
      next: (job) => {
        this.job.set(job);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.status === 404 ? 'This job does not exist.' : errorMessage(err));
        this.loading.set(false);
      },
    });
  }

  apply() {
    const job = this.job();
    if (!job) return;
    this.busy.set(true);
    this.applications.apply(job.id, this.coverLetter.trim() || null).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.success('Application sent! Good luck.');
        this.router.navigate(['/my-applications']);
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(errorMessage(err, 'The application could not be sent.'));
      },
    });
  }

  deactivate() {
    const job = this.job();
    if (!job || !confirm('Deactivate this job? It will no longer be listed.')) return;
    this.busy.set(true);
    this.jobs.deactivate(job.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.job.set({ ...job, isActive: false });
        this.toast.success('Job deactivated.');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(errorMessage(err));
      },
    });
  }

  reactivate() {
    const job = this.job();
    if (!job) return;
    this.busy.set(true);
    this.jobs.reactivate(job.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.job.set({ ...job, isActive: true });
        this.toast.success('Job reactivated.');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(errorMessage(err));
      },
    });
  }
}
