import { Component, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  template: `
    @if (totalPages() > 1) {
      <nav class="pager">
        <button
          class="btn btn-ghost btn-sm"
          [disabled]="page() <= 1"
          (click)="pageChange.emit(page() - 1)"
        >
          ← Previous
        </button>
        <span class="muted small"
          >Page {{ page() }} of {{ totalPages() }} · {{ totalCount() }} results</span
        >
        <button
          class="btn btn-ghost btn-sm"
          [disabled]="page() >= totalPages()"
          (click)="pageChange.emit(page() + 1)"
        >
          Next →
        </button>
      </nav>
    }
  `,
  styles: `
    .pager {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 1rem;
      margin-top: 1.5rem;
    }
  `,
})
export class Pagination {
  page = input.required<number>();
  pageSize = input.required<number>();
  totalCount = input.required<number>();
  pageChange = output<number>();

  totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalCount() / Math.max(1, this.pageSize()))),
  );
}
