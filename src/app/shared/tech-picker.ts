import { Component, computed, input, model, signal } from '@angular/core';
import { Technology } from '../core/models';

/** Multi-select of technologies, shown as toggle chips with a quick filter. */
@Component({
  selector: 'app-tech-picker',
  template: `
    @if (technologies().length > 8) {
      <input
        class="input filter"
        placeholder="Filter technologies…"
        [value]="query()"
        (input)="query.set($any($event.target).value)"
      />
    }
    <div class="chips">
      @for (t of visible(); track t.id) {
        <button
          type="button"
          class="chip chip-toggle"
          [class.selected]="isSelected(t.id)"
          (click)="toggle(t.id)"
        >
          {{ t.name }}
        </button>
      } @empty {
        <span class="muted small">No technologies available.</span>
      }
    </div>
  `,
  styles: `
    .filter {
      margin-bottom: 0.5rem;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      max-height: 180px;
      overflow-y: auto;
    }
  `,
})
export class TechPicker {
  technologies = input<Technology[]>([]);
  selected = model<string[]>([]);
  query = signal('');

  visible = computed(() => {
    const q = this.query().toLowerCase().trim();
    return q
      ? this.technologies().filter((t) => t.name.toLowerCase().includes(q))
      : this.technologies();
  });

  isSelected(id: string) {
    return this.selected().includes(id);
  }

  toggle(id: string) {
    this.selected.update((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );
  }
}
