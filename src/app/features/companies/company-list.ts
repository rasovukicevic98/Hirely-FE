import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CompanyApi, errorMessage } from '../../core/api';
import { Company } from '../../core/models';
import { Pagination } from '../../shared/pagination';

const PAGE_SIZE = 12;

@Component({
  selector: 'app-company-list',
  imports: [FormsModule, RouterLink, Pagination],
  template: `
    <div class="page-header">
      <div>
        <h1>Companies</h1>
        <p class="muted">Companies hiring on Hirely.</p>
      </div>
      <form class="row" (ngSubmit)="load(1)">
        <input class="input" name="search" [(ngModel)]="search" placeholder="Search by name" />
        <button class="btn btn-primary" type="submit">Search</button>
      </form>
    </div>

    @if (loading()) {
      <div class="spinner"></div>
    } @else if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    } @else {
      <div class="grid grid-2">
        @for (c of companies(); track c.id) {
          <a class="card card-link company" [routerLink]="['/companies', c.id]">
            <span class="logo">{{ c.name.charAt(0).toUpperCase() }}</span>
            <div>
              <h3>{{ c.name }}</h3>
              <div class="muted small">{{ c.location }}</div>
              <p class="muted small desc">{{ c.description }}</p>
            </div>
          </a>
        } @empty {
          <div class="card empty">No companies found.</div>
        }
      </div>
      <app-pagination
        [page]="page()"
        [pageSize]="pageSize"
        [totalCount]="totalCount()"
        (pageChange)="load($event)"
      />
    }
  `,
  styles: `
    .company {
      display: flex;
      gap: 1rem;
      align-items: flex-start;
    }
    .logo {
      flex: none;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: var(--primary-50);
      color: var(--primary-600);
      font-weight: 800;
      font-size: 1.1rem;
    }
    h3 {
      margin: 0;
    }
    .desc {
      margin: 0.35rem 0 0;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `,
})
export class CompanyListPage {
  private api = inject(CompanyApi);
  protected companies = signal<Company[]>([]);
  protected page = signal(1);
  protected totalCount = signal(0);
  protected loading = signal(true);
  protected error = signal('');
  protected pageSize = PAGE_SIZE;
  protected search = '';

  constructor() {
    this.load(1);
  }

  load(page: number) {
    this.loading.set(true);
    this.api.list(page, PAGE_SIZE, this.search).subscribe({
      next: (res) => {
        this.companies.set(res.items ?? []);
        this.totalCount.set(res.totalCount);
        this.page.set(page);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(errorMessage(err, 'Companies could not be loaded.'));
        this.loading.set(false);
      },
    });
  }
}
