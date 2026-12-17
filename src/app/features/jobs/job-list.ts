import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth';
import { JobPostApi, TechnologyApi, errorMessage } from '../../core/api';
import { JobPost, JobPostQuery, Technology } from '../../core/models';
import { JobCard } from '../../shared/job-card';
import { Pagination } from '../../shared/pagination';
import { TechPicker } from '../../shared/tech-picker';

const PAGE_SIZE = 8;

@Component({
  selector: 'app-job-list',
  imports: [FormsModule, RouterLink, JobCard, Pagination, TechPicker],
  template: `
    <div class="page-header">
      <div>
        <h1>Jobs</h1>
        <p class="muted">Search and filter open positions.</p>
      </div>
      @if (auth.isEmployer() || auth.isAdmin()) {
        <a class="btn btn-primary" routerLink="/jobs/new">+ Post a job</a>
      }
    </div>

    <div class="layout">
      <aside class="card filters">
        <form class="stack" (ngSubmit)="apply()">
          <div class="field">
            <label for="search">Keyword</label>
            <input
              id="search"
              class="input"
              name="search"
              [(ngModel)]="search"
              placeholder="Title or description"
            />
          </div>
          <div class="field">
            <label for="sort">Sort by</label>
            <select
              id="sort"
              class="input"
              name="sort"
              [(ngModel)]="sortBy"
              (ngModelChange)="apply()"
            >
              <option value="newest">Newest first</option>
              <option value="expiring">Expiring soon</option>
            </select>
          </div>
          <div class="field">
            <label>Technologies</label>
            <app-tech-picker [technologies]="technologies()" [(selected)]="techIds" />
          </div>
          <div class="row">
            <button class="btn btn-primary" type="submit">Apply filters</button>
            <button class="btn btn-ghost" type="button" (click)="reset()">Reset</button>
          </div>
        </form>
      </aside>

      <section>
        @if (loading()) {
          <div class="spinner"></div>
        } @else if (error()) {
          <div class="alert alert-error">{{ error() }}</div>
        } @else {
          <p class="muted small count">
            {{ totalCount() }} job{{ totalCount() === 1 ? '' : 's' }} found
          </p>
          <div class="grid grid-2">
            @for (job of jobs(); track job.id) {
              <app-job-card [job]="job" [technologies]="technologies()" />
            } @empty {
              <div class="empty card">No jobs match your filters.</div>
            }
          </div>
          <app-pagination
            [page]="page()"
            [pageSize]="pageSize"
            [totalCount]="totalCount()"
            (pageChange)="goToPage($event)"
          />
        }
      </section>
    </div>
  `,
  styles: `
    .layout {
      display: grid;
      grid-template-columns: 280px 1fr;
      gap: 1.5rem;
      align-items: start;
    }
    .filters {
      position: sticky;
      top: 84px;
    }
    .count {
      margin-bottom: 0.75rem;
    }
    @media (max-width: 860px) {
      .layout {
        grid-template-columns: 1fr;
      }
      .filters {
        position: static;
      }
    }
  `,
})
export class JobListPage {
  protected auth = inject(AuthService);
  private api = inject(JobPostApi);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  protected technologies = signal<Technology[]>([]);
  protected jobs = signal<JobPost[]>([]);
  protected totalCount = signal(0);
  protected page = signal(1);
  protected loading = signal(true);
  protected error = signal('');
  protected pageSize = PAGE_SIZE;

  protected search = '';
  protected sortBy: 'newest' | 'expiring' = 'newest';
  protected techIds: string[] = [];

  constructor() {
    inject(TechnologyApi)
      .all()
      .subscribe({ next: (t) => this.technologies.set(t), error: () => {} });

    // The URL is the source of truth for filters, so results can be shared and survive reloads.
    this.route.queryParamMap.subscribe((params) => {
      this.search = params.get('search') ?? '';
      this.sortBy = params.get('sort') === 'expiring' ? 'expiring' : 'newest';
      this.techIds = params.getAll('tech');
      this.page.set(Number(params.get('page')) || 1);
      this.load({
        page: this.page(),
        pageSize: PAGE_SIZE,
        search: this.search,
        sortBy: this.sortBy,
        technologyIds: this.techIds,
      });
    });
  }

  apply(page = 1) {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: this.search.trim() || null,
        sort: this.sortBy === 'expiring' ? 'expiring' : null,
        tech: this.techIds.length ? this.techIds : null,
        page: page > 1 ? page : null,
      },
    });
  }

  goToPage(page: number) {
    this.apply(page);
  }

  reset() {
    this.search = '';
    this.sortBy = 'newest';
    this.techIds = [];
    this.apply();
  }

  private load(q: JobPostQuery) {
    this.loading.set(true);
    this.error.set('');
    this.api.list(q).subscribe({
      next: (res) => {
        this.jobs.set(res.items);
        this.totalCount.set(res.totalCount);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Jobs could not be loaded.'));
        this.loading.set(false);
      },
    });
  }
}
