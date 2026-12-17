import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { CompanyApi, errorMessage } from '../core/api';
import { Company, CompanyRequest } from '../core/models';
import { ToastService } from '../core/toast';

/** Modal to create or edit a company. */
@Component({
  selector: 'app-company-form',
  imports: [FormsModule],
  template: `
    <div class="modal-backdrop" (click)="closed.emit()">
      <form
        #f="ngForm"
        class="card modal stack"
        (click)="$event.stopPropagation()"
        (ngSubmit)="save(f)"
      >
        <h2>{{ company() ? 'Edit company' : 'New company' }}</h2>
        <div class="field">
          <label for="name">Name</label>
          <input id="name" class="input" name="name" [(ngModel)]="model.name" required />
        </div>
        <div class="field">
          <label for="pib">PIB (tax ID)</label>
          <input
            id="pib"
            class="input"
            name="pib"
            [(ngModel)]="model.pib"
            required
            pattern="^\\d{9}$"
            #pib="ngModel"
            inputmode="numeric"
            maxlength="9"
          />
          @if (pib.touched && pib.invalid) {
            <span class="error">PIB must have exactly 9 digits.</span>
          }
        </div>
        <div class="field">
          <label for="location">Location</label>
          <input
            id="location"
            class="input"
            name="location"
            [(ngModel)]="model.location"
            required
          />
        </div>
        <div class="field">
          <label for="description">Description</label>
          <textarea
            id="description"
            class="input"
            name="description"
            [(ngModel)]="model.description"
            required
          ></textarea>
        </div>
        <div class="row">
          <button class="btn btn-primary" type="submit" [disabled]="saving()">
            {{ saving() ? 'Saving…' : 'Save' }}
          </button>
          <button class="btn btn-ghost" type="button" (click)="closed.emit()">Cancel</button>
        </div>
      </form>
    </div>
  `,
})
export class CompanyForm implements OnInit {
  company = input<Company | null>(null);
  saved = output<void>();
  closed = output<void>();

  private api = inject(CompanyApi);
  private toast = inject(ToastService);
  protected saving = signal(false);
  protected model: CompanyRequest = { name: '', pib: '', location: '', description: '' };

  ngOnInit() {
    const c = this.company();
    if (c)
      this.model = { name: c.name, pib: c.pib, location: c.location, description: c.description };
  }

  save(form: NgForm) {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }
    const c = this.company();
    const body = {
      name: this.model.name.trim(),
      pib: this.model.pib.trim(),
      location: this.model.location.trim(),
      description: this.model.description.trim(),
    };
    this.saving.set(true);
    (c ? this.api.update(c.id, body) : this.api.create(body)).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(c ? 'Company updated.' : 'Company created.');
        this.saved.emit();
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.error(errorMessage(err, 'The company could not be saved.'));
      },
    });
  }
}
