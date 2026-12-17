import { Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { JobPost, Technology } from '../core/models';

@Component({
  selector: 'app-job-card',
  imports: [RouterLink, DatePipe],
  template: `
    <a class="card card-link job" [routerLink]="['/jobs', job().id]">
      <div class="row between top">
        <div>
          <h3>{{ job().title }}</h3>
          <div class="muted small">
            {{ job().companyName || 'Unknown company' }} · {{ job().location }}
          </div>
        </div>
        @if (!job().isActive) {
          <span class="status status-inactive">Inactive</span>
        }
      </div>
      <p class="desc">{{ job().description }}</p>
      <div class="row tags">
        <span class="chip chip-primary">{{ job().seniority }}</span>
        <span class="chip">{{ job().workModel }}</span>
        @for (t of techNames(); track t) {
          <span class="chip">{{ t }}</span>
        }
      </div>
      @if (job().validUntil) {
        <div class="muted small deadline">
          Apply until {{ job().validUntil | date: 'mediumDate' }}
        </div>
      }
    </a>
  `,
  styles: `
    .job {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      height: 100%;
    }
    .top {
      align-items: flex-start;
    }
    h3 {
      margin: 0 0 0.15rem;
    }
    .desc {
      color: var(--muted);
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
      margin: 0;
      white-space: pre-line;
    }
    .tags {
      gap: 0.4rem;
    }
    .deadline {
      margin-top: auto;
    }
  `,
})
export class JobCard {
  job = input.required<JobPost>();
  technologies = input<Technology[]>([]);

  techNames = computed(() => {
    const byId = new Map(this.technologies().map((t) => [t.id, t.name]));
    return this.job()
      .requiredTechnologies.map((id) => byId.get(id))
      .filter((n): n is string => !!n);
  });
}
