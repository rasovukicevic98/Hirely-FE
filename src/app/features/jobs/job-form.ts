import { Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CompanyApi, JobPostApi, TechnologyApi, errorMessage } from '../../core/api';
import { Company, SENIORITIES, Technology, WORK_MODELS } from '../../core/models';
import { ToastService } from '../../core/toast';
import { TechPicker } from '../../shared/tech-picker';

interface JobFormModel {
  title: string;
  description: string;
  location: string;
  companyId: string;
  validUntil: string;
  coverLetter: boolean;
  workModel: number;
  seniority: number;
  requiredTechnologies: string[];
}

/** Create (/jobs/new) and edit (/jobs/:id/edit) a job post. */
@Component({
  selector: 'app-job-form',
  imports: [FormsModule, RouterLink, TechPicker],
  template: `
    <a [routerLink]="id() ? ['/jobs', id()] : '/employer'" class="small">← Back</a>
    <div class="page-header mt">
      <div>
        <h1>{{ id() ? 'Edit job' : 'Post a new job' }}</h1>
        <p class="muted">
          {{
            id()
              ? 'Update the details of this job post.'
              : 'Describe the position you are hiring for.'
          }}
        </p>
      </div>
    </div>

    @if (loading()) {
      <div class="spinner"></div>
    } @else if (!id() && !companies().length) {
      <div class="card empty">
        <p>You need a company before you can post a job.</p>
        <a class="btn btn-primary" routerLink="/employer">Create a company</a>
      </div>
    } @else {
      <form #f="ngForm" class="card form-grid" (ngSubmit)="save(f)">
        <div class="field full">
          <label for="title">Job title</label>
          <input
            id="title"
            class="input"
            name="title"
            [(ngModel)]="model.title"
            required
            maxlength="100"
            #title="ngModel"
          />
          @if (title.touched && title.invalid) {
            <span class="error">Title is required (max 100 characters).</span>
          }
        </div>

        @if (!id()) {
          <div class="field">
            <label for="company">Company</label>
            <select
              id="company"
              class="input"
              name="companyId"
              [(ngModel)]="model.companyId"
              required
            >
              @for (c of companies(); track c.id) {
                <option [value]="c.id">{{ c.name }}</option>
              }
            </select>
          </div>
        }

        <div class="field">
          <label for="location">Location</label>
          <input
            id="location"
            class="input"
            name="location"
            [(ngModel)]="model.location"
            required
            placeholder="e.g. Podgorica"
          />
        </div>

        <div class="field">
          <label for="seniority">Seniority</label>
          <select id="seniority" class="input" name="seniority" [(ngModel)]="model.seniority">
            @for (s of seniorities; track s; let i = $index) {
              <option [ngValue]="i">{{ s }}</option>
            }
          </select>
        </div>

        <div class="field">
          <label for="workModel">Work model</label>
          <select id="workModel" class="input" name="workModel" [(ngModel)]="model.workModel">
            @for (w of workModels; track w; let i = $index) {
              <option [ngValue]="i">{{ w }}</option>
            }
          </select>
        </div>

        <div class="field">
          <label for="validUntil">Apply until</label>
          <input
            id="validUntil"
            type="date"
            class="input"
            name="validUntil"
            [(ngModel)]="model.validUntil"
            [min]="today"
          />
          <span class="hint">Leave empty to keep the job open until filled.</span>
        </div>

        <div class="field full">
          <label for="description">Description</label>
          <textarea
            id="description"
            class="input"
            name="description"
            [(ngModel)]="model.description"
            required
            rows="8"
          ></textarea>
        </div>

        <div class="field full">
          <label>Required technologies</label>
          <app-tech-picker
            [technologies]="technologies()"
            [(selected)]="model.requiredTechnologies"
          />
        </div>

        <label class="checkbox full">
          <input type="checkbox" name="coverLetter" [(ngModel)]="model.coverLetter" />
          Require a cover letter from candidates
        </label>

        <div class="row full">
          <button class="btn btn-primary" type="submit" [disabled]="saving()">
            {{ saving() ? 'Saving…' : id() ? 'Save changes' : 'Publish job' }}
          </button>
          <a class="btn btn-ghost" [routerLink]="id() ? ['/jobs', id()] : '/employer'">Cancel</a>
        </div>
      </form>
    }
  `,
  styles: `
    .mt {
      margin-top: 1rem;
    }
  `,
})
export class JobFormPage {
  /** Present when editing. */
  id = input<string>();

  private jobs = inject(JobPostApi);
  private companyApi = inject(CompanyApi);
  private toast = inject(ToastService);
  private router = inject(Router);

  protected seniorities = SENIORITIES;
  protected workModels = WORK_MODELS;
  protected today = new Date().toISOString().slice(0, 10);
  protected companies = signal<Company[]>([]);
  protected technologies = signal<Technology[]>([]);
  protected loading = signal(true);
  protected saving = signal(false);

  protected model: JobFormModel = {
    title: '',
    description: '',
    location: '',
    companyId: '',
    validUntil: '',
    coverLetter: false,
    workModel: 0,
    seniority: 0,
    requiredTechnologies: [],
  };

  constructor() {
    inject(TechnologyApi)
      .all()
      .subscribe({ next: (t) => this.technologies.set(t), error: () => {} });

    effect(() => {
      const id = this.id();
      if (id) this.loadJob(id);
      else this.loadCompanies();
    });
  }

  private loadCompanies() {
    this.companyApi.mine().subscribe({
      next: (list) => {
        this.companies.set(list ?? []);
        this.model.companyId = list?.[0]?.id ?? '';
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error(errorMessage(err, 'Your companies could not be loaded.'));
        this.loading.set(false);
      },
    });
  }

  private loadJob(id: string) {
    this.jobs.get(id).subscribe({
      next: (job) => {
        this.model = {
          title: job.title,
          description: job.description,
          location: job.location,
          companyId: job.companyId,
          validUntil: job.validUntil ? job.validUntil.slice(0, 10) : '',
          coverLetter: job.coverLetter,
          workModel: WORK_MODELS.indexOf(job.workModel),
          seniority: SENIORITIES.indexOf(job.seniority),
          requiredTechnologies: [...job.requiredTechnologies],
        };
        this.loading.set(false);
      },
      error: (err) => {
        this.toast.error(errorMessage(err, 'The job could not be loaded.'));
        this.router.navigate(['/employer']);
      },
    });
  }

  save(form: NgForm) {
    if (form.invalid) {
      form.control.markAllAsTouched();
      this.toast.error('Please fill in all required fields.');
      return;
    }
    // Send the end of the chosen day, so "apply until" includes that day.
    const validUntil = this.model.validUntil
      ? new Date(`${this.model.validUntil}T23:59:59`).toISOString()
      : null;
    const body = {
      title: this.model.title.trim(),
      description: this.model.description.trim(),
      location: this.model.location.trim(),
      validUntil,
      coverLetter: this.model.coverLetter,
      workModel: this.model.workModel,
      seniority: this.model.seniority,
      requiredTechnologies: this.model.requiredTechnologies,
    };

    this.saving.set(true);
    const id = this.id();
    const request = id
      ? this.jobs.update(id, body)
      : this.jobs.create({ ...body, companyId: this.model.companyId });
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(id ? 'Job updated.' : 'Job published!');
        this.router.navigate(id ? ['/jobs', id] : ['/employer']);
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(errorMessage(err, 'The job could not be saved.'));
      },
    });
  }
}
