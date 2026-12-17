import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CompanyApi, TechnologyApi, errorMessage } from '../../core/api';
import { Company, Technology } from '../../core/models';
import { ToastService } from '../../core/toast';
import { CompanyForm } from '../../shared/company-form';
import { Pagination } from '../../shared/pagination';

const PAGE_SIZE = 10;

@Component({
  selector: 'app-admin',
  imports: [FormsModule, RouterLink, CompanyForm, Pagination],
  template: `
    <div class="page-header">
      <div>
        <h1>Administration</h1>
        <p class="muted">Manage technologies and companies.</p>
      </div>
    </div>

    <div class="layout">
      <section class="card stack">
        <h2>Technologies</h2>
        <form class="row" (ngSubmit)="addTechnology()">
          <input
            class="input grow"
            name="tech"
            [(ngModel)]="newTech"
            maxlength="30"
            placeholder="e.g. Angular"
          />
          <button class="btn btn-primary" type="submit" [disabled]="!newTech.trim()">Add</button>
        </form>
        <div class="row tags">
          @for (t of technologies(); track t.id) {
            <span class="chip">{{ t.name }}</span>
          } @empty {
            <span class="muted small">No technologies yet.</span>
          }
        </div>
      </section>

      <section class="card stack">
        <div class="row between">
          <h2>Companies</h2>
          <form class="row" (ngSubmit)="loadCompanies(1)">
            <input class="input" name="search" [(ngModel)]="search" placeholder="Search" />
          </form>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>PIB</th>
                <th>Owner</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (c of companies(); track c.id) {
                <tr>
                  <td>
                    <a [routerLink]="['/companies', c.id]">{{ c.name }}</a>
                  </td>
                  <td>{{ c.pib }}</td>
                  <td class="muted small">{{ c.createdByEmail || '—' }}</td>
                  <td class="actions">
                    <button class="btn btn-ghost btn-sm" (click)="editing.set(c)">Edit</button>
                    <button class="btn btn-danger btn-sm" (click)="deleteCompany(c)">Delete</button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="4" class="muted">No companies.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination
          [page]="page()"
          [pageSize]="pageSize"
          [totalCount]="totalCount()"
          (pageChange)="loadCompanies($event)"
        />

        <form class="restore" (ngSubmit)="enableCompany()">
          <div class="field">
            <label for="restore">Restore a deleted company</label>
            <div class="row">
              <input
                id="restore"
                class="input grow"
                name="restore"
                [(ngModel)]="restoreId"
                placeholder="Company ID"
              />
              <button class="btn btn-ghost" type="submit" [disabled]="!restoreId.trim()">
                Restore
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>

    @if (editing(); as c) {
      <app-company-form
        [company]="c"
        (saved)="editing.set(null); loadCompanies(page())"
        (closed)="editing.set(null)"
      />
    }
  `,
  styles: `
    .layout {
      display: grid;
      grid-template-columns: 340px 1fr;
      gap: 1.5rem;
      align-items: start;
    }
    .grow {
      flex: 1;
      min-width: 0;
    }
    .tags {
      gap: 0.4rem;
    }
    .actions {
      display: flex;
      gap: 0.4rem;
      justify-content: flex-end;
    }
    .restore {
      border-top: 1px solid var(--border);
      padding-top: 1rem;
    }
    @media (max-width: 860px) {
      .layout {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class AdminPage {
  private techApi = inject(TechnologyApi);
  private companyApi = inject(CompanyApi);
  private toast = inject(ToastService);

  protected technologies = signal<Technology[]>([]);
  protected companies = signal<Company[]>([]);
  protected page = signal(1);
  protected totalCount = signal(0);
  protected pageSize = PAGE_SIZE;
  protected editing = signal<Company | null>(null);
  protected newTech = '';
  protected search = '';
  protected restoreId = '';

  constructor() {
    this.loadTechnologies();
    this.loadCompanies(1);
  }

  private loadTechnologies() {
    this.techApi.all().subscribe({
      next: (t) => this.technologies.set(t),
      error: (err) => this.toast.error(errorMessage(err, 'Technologies could not be loaded.')),
    });
  }

  loadCompanies(page: number) {
    this.companyApi.list(page, PAGE_SIZE, this.search).subscribe({
      next: (res) => {
        this.companies.set(res.items ?? []);
        this.totalCount.set(res.totalCount);
        this.page.set(page);
      },
      error: (err) => this.toast.error(errorMessage(err, 'Companies could not be loaded.')),
    });
  }

  addTechnology() {
    const name = this.newTech.trim();
    if (this.technologies().some((t) => t.name.toLowerCase() === name.toLowerCase())) {
      this.toast.error(`${name} already exists.`);
      return;
    }
    this.techApi.create(name).subscribe({
      next: () => {
        this.newTech = '';
        this.toast.success(`${name} added.`);
        this.techApi.refresh();
        this.loadTechnologies();
      },
      error: (err) => this.toast.error(errorMessage(err, 'The technology could not be added.')),
    });
  }

  deleteCompany(c: Company) {
    if (!confirm(`Delete "${c.name}"? You can restore it later by its ID: ${c.id}`)) return;
    this.companyApi.delete(c.id).subscribe({
      next: () => {
        this.toast.success('Company deleted.');
        this.loadCompanies(this.page());
      },
      error: (err) => this.toast.error(errorMessage(err)),
    });
  }

  enableCompany() {
    this.companyApi.enable(this.restoreId.trim()).subscribe({
      next: () => {
        this.restoreId = '';
        this.toast.success('Company restored.');
        this.loadCompanies(this.page());
      },
      error: (err) => this.toast.error(errorMessage(err, 'The company could not be restored.')),
    });
  }
}
