import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth';
import { JobPostApi, TechnologyApi } from '../../core/api';
import { JobPost, Technology } from '../../core/models';
import { JobCard } from '../../shared/job-card';

@Component({
  selector: 'app-home',
  imports: [RouterLink, FormsModule, JobCard],
  template: `
    <section class="hero">
      <h1>Find the job that fits you.</h1>
      <p class="muted lead">
        Browse open positions from companies hiring right now, or post a job and meet your next
        teammate.
      </p>
      <form class="search card" (ngSubmit)="search()">
        <input class="input" name="q" [(ngModel)]="query" placeholder="Job title, keyword…" />
        <button class="btn btn-primary" type="submit">Search jobs</button>
      </form>
      <div class="row cta">
        @if (!auth.isAuthenticated()) {
          <button class="btn btn-ghost" (click)="auth.register()">Create an account</button>
        } @else if (auth.isEmployer() || auth.isAdmin()) {
          <a class="btn btn-ghost" routerLink="/jobs/new">Post a job</a>
        } @else if (auth.isJobSeeker()) {
          <a class="btn btn-ghost" routerLink="/profile">Upload your CV</a>
        }
      </div>
    </section>

    <section>
      <div class="row between section-head">
        <h2>Latest jobs</h2>
        <a routerLink="/jobs">See all jobs →</a>
      </div>
      @if (loading()) {
        <div class="spinner"></div>
      } @else if (error()) {
        <div class="alert alert-error">{{ error() }}</div>
      } @else {
        <div class="grid grid-2">
          @for (job of jobs(); track job.id) {
            <app-job-card [job]="job" [technologies]="technologies()" />
          } @empty {
            <div class="empty card">No jobs posted yet.</div>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .hero {
      text-align: center;
      padding: 2.5rem 0 3rem;
    }
    h1 {
      font-size: 2.4rem;
      letter-spacing: -0.02em;
    }
    .lead {
      font-size: 1.1rem;
      max-width: 560px;
      margin: 0 auto 1.5rem;
    }
    .search {
      display: flex;
      gap: 0.5rem;
      max-width: 600px;
      margin: 0 auto;
      padding: 0.5rem;
    }
    .cta {
      justify-content: center;
      margin-top: 1rem;
    }
    .section-head {
      margin-bottom: 1rem;
    }
  `,
})
export class HomePage {
  protected auth = inject(AuthService);
  private router = inject(Router);
  protected jobs = signal<JobPost[]>([]);
  protected technologies = signal<Technology[]>([]);
  protected loading = signal(true);
  protected error = signal('');
  protected query = '';

  constructor() {
    inject(TechnologyApi)
      .all()
      .subscribe({ next: (t) => this.technologies.set(t), error: () => {} });
    inject(JobPostApi)
      .list({ page: 1, pageSize: 4 })
      .subscribe({
        next: (page) => {
          this.jobs.set(page.items);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Jobs could not be loaded. Is the backend running?');
          this.loading.set(false);
        },
      });
  }

  search() {
    this.router.navigate(['/jobs'], { queryParams: { search: this.query || null } });
  }
}
