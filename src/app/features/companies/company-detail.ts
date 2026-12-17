import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CompanyApi, JobPostApi, TechnologyApi, errorMessage } from '../../core/api';
import { Company, JobPost, Technology } from '../../core/models';
import { JobCard } from '../../shared/job-card';

@Component({
  selector: 'app-company-detail',
  imports: [RouterLink, JobCard],
  template: `
    <a routerLink="/companies" class="small">← Back to companies</a>
    @if (loading()) {
      <div class="spinner"></div>
    } @else if (error()) {
      <div class="alert alert-error mt">{{ error() }}</div>
    } @else if (company(); as c) {
      <section class="card mt head">
        <span class="logo">{{ c.name.charAt(0).toUpperCase() }}</span>
        <div>
          <h1>{{ c.name }}</h1>
          <div class="muted">{{ c.location }} · PIB {{ c.pib }}</div>
          <p class="desc">{{ c.description }}</p>
        </div>
      </section>

      <h2 class="mt">Open positions</h2>
      <div class="grid grid-2">
        @for (job of jobs(); track job.id) {
          <app-job-card [job]="job" [technologies]="technologies()" />
        } @empty {
          <div class="card empty">This company has no open positions right now.</div>
        }
      </div>
    }
  `,
  styles: `
    .mt {
      margin-top: 1.25rem;
    }
    .head {
      display: flex;
      gap: 1.25rem;
      align-items: flex-start;
    }
    .logo {
      flex: none;
      display: grid;
      place-items: center;
      width: 64px;
      height: 64px;
      border-radius: 14px;
      background: var(--primary-50);
      color: var(--primary-600);
      font-weight: 800;
      font-size: 1.6rem;
    }
    .desc {
      margin-top: 0.75rem;
      white-space: pre-line;
    }
  `,
})
export class CompanyDetailPage {
  id = input.required<string>();
  private companies = inject(CompanyApi);
  private jobApi = inject(JobPostApi);
  protected company = signal<Company | null>(null);
  protected jobs = signal<JobPost[]>([]);
  protected technologies = signal<Technology[]>([]);
  protected loading = signal(true);
  protected error = signal('');

  constructor() {
    inject(TechnologyApi)
      .all()
      .subscribe({ next: (t) => this.technologies.set(t), error: () => {} });
    effect(() => this.load(this.id()));
  }

  private load(id: string) {
    this.loading.set(true);
    this.companies.get(id).subscribe({
      next: (c) => {
        this.company.set(c);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.status === 404 ? 'This company does not exist.' : errorMessage(err));
        this.loading.set(false);
      },
    });
    // The API has no "jobs by company" filter, so active jobs are filtered here.
    this.jobApi.list({ page: 1, pageSize: 200 }).subscribe({
      next: (res) => this.jobs.set(res.items.filter((j) => j.companyId === id)),
      error: () => {},
    });
  }
}
