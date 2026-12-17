import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth';
import { CompanyApi, JobPostApi, errorMessage } from '../../core/api';
import { Company, JobPost } from '../../core/models';
import { ToastService } from '../../core/toast';
import { CompanyForm } from '../../shared/company-form';
import { Pagination } from '../../shared/pagination';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-employer-dashboard',
  imports: [RouterLink, DatePipe, CompanyForm, Pagination],
  template: `
    <div class="page-header">
      <div>
        <h1>Employer dashboard</h1>
        <p class="muted">Manage your companies, job posts and applicants.</p>
      </div>
      <a class="btn btn-primary" routerLink="/jobs/new">+ Post a job</a>
    </div>

    <section class="card section">
      <div class="row between head">
        <h2>My companies</h2>
        <button class="btn btn-ghost btn-sm" (click)="openCompany(null)">+ New company</button>
      </div>
      @if (companiesLoading()) {
        <div class="spinner"></div>
      } @else {
        <div class="grid grid-2">
          @for (c of companies(); track c.id) {
            <div class="company">
              <div>
                <a [routerLink]="['/companies', c.id]"
                  ><strong>{{ c.name }}</strong></a
                >
                <div class="muted small">{{ c.location }} · PIB {{ c.pib }}</div>
              </div>
              <div class="row">
                <button class="btn btn-ghost btn-sm" (click)="openCompany(c)">Edit</button>
                <button class="btn btn-danger btn-sm" (click)="deleteCompany(c)">Delete</button>
              </div>
            </div>
          } @empty {
            <p class="muted">You have no companies yet. Create one to start posting jobs.</p>
          }
        </div>
      }
    </section>

    @if (auth.isEmployer()) {
      <section class="card section">
        <div class="row between head">
          <h2>My job posts</h2>
          <span class="muted small">{{ totalCount() }} total</span>
        </div>
        @if (jobsLoading()) {
          <div class="spinner"></div>
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Company</th>
                  <th>Apply until</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (j of jobs(); track j.id) {
                  <tr>
                    <td>
                      <a [routerLink]="['/jobs', j.id]">{{ j.title }}</a>
                    </td>
                    <td>{{ j.companyName }}</td>
                    <td>{{ j.validUntil ? (j.validUntil | date: 'mediumDate') : '—' }}</td>
                    <td>
                      <span
                        [class]="j.isActive ? 'status status-active' : 'status status-inactive'"
                      >
                        {{ j.isActive ? 'Active' : 'Inactive' }}
                      </span>
                    </td>
                    <td class="actions">
                      <a class="btn btn-ghost btn-sm" [routerLink]="['/jobs', j.id, 'applications']"
                        >Applicants</a
                      >
                      <a class="btn btn-ghost btn-sm" [routerLink]="['/jobs', j.id, 'edit']"
                        >Edit</a
                      >
                      @if (j.isActive) {
                        <button class="btn btn-danger btn-sm" (click)="toggleJob(j)">
                          Deactivate
                        </button>
                      } @else {
                        <button class="btn btn-success btn-sm" (click)="toggleJob(j)">
                          Reactivate
                        </button>
                      }
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="5" class="muted">No job posts yet.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <app-pagination
            [page]="page()"
            [pageSize]="pageSize"
            [totalCount]="totalCount()"
            (pageChange)="loadJobs($event)"
          />
        }
      </section>
    }

    @if (editing() !== undefined) {
      <app-company-form
        [company]="editing() ?? null"
        (saved)="companySaved()"
        (closed)="editing.set(undefined)"
      />
    }
  `,
  styles: `
    .section {
      margin-bottom: 1.5rem;
    }
    .head {
      margin-bottom: 1rem;
    }
    .company {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 0.85rem 1rem;
    }
    .actions {
      display: flex;
      gap: 0.4rem;
      justify-content: flex-end;
      flex-wrap: wrap;
    }
  `,
})
export class EmployerDashboardPage {
  protected auth = inject(AuthService);
  private companyApi = inject(CompanyApi);
  private jobApi = inject(JobPostApi);
  private toast = inject(ToastService);

  protected companies = signal<Company[]>([]);
  protected companiesLoading = signal(true);
  protected jobs = signal<JobPost[]>([]);
  protected jobsLoading = signal(true);
  protected page = signal(1);
  protected totalCount = signal(0);
  protected pageSize = PAGE_SIZE;
  /** undefined = closed, null = new company, Company = edit. */
  protected editing = signal<Company | null | undefined>(undefined);

  constructor() {
    this.loadCompanies();
    this.auth.whenReady().then(() => {
      if (this.auth.isEmployer()) this.loadJobs(1);
    });
  }

  loadCompanies() {
    this.companiesLoading.set(true);
    this.companyApi.mine().subscribe({
      next: (list) => {
        this.companies.set(list ?? []);
        this.companiesLoading.set(false);
      },
      error: (err) => {
        this.toast.error(errorMessage(err, 'Companies could not be loaded.'));
        this.companiesLoading.set(false);
      },
    });
  }

  loadJobs(page: number) {
    this.jobsLoading.set(true);
    this.jobApi.mine({ page, pageSize: PAGE_SIZE }).subscribe({
      next: (res) => {
        this.jobs.set(res.items);
        this.totalCount.set(res.totalCount);
        this.page.set(page);
        this.jobsLoading.set(false);
      },
      error: (err) => {
        this.toast.error(errorMessage(err, 'Job posts could not be loaded.'));
        this.jobsLoading.set(false);
      },
    });
  }

  openCompany(c: Company | null) {
    this.editing.set(c);
  }

  companySaved() {
    this.editing.set(undefined);
    this.loadCompanies();
  }

  deleteCompany(c: Company) {
    if (!confirm(`Delete "${c.name}"?`)) return;
    this.companyApi.delete(c.id).subscribe({
      next: () => {
        this.toast.success('Company deleted.');
        this.loadCompanies();
      },
      error: (err) => this.toast.error(errorMessage(err)),
    });
  }

  toggleJob(j: JobPost) {
    const request = j.isActive ? this.jobApi.deactivate(j.id) : this.jobApi.reactivate(j.id);
    request.subscribe({
      next: () => {
        this.toast.success(j.isActive ? 'Job deactivated.' : 'Job reactivated.');
        this.jobs.update((list) =>
          list.map((x) => (x.id === j.id ? { ...x, isActive: !j.isActive } : x)),
        );
      },
      error: (err) => this.toast.error(errorMessage(err)),
    });
  }
}
