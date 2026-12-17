import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth';
import { CvApi, errorMessage } from '../../core/api';
import { ToastService } from '../../core/toast';
import { saveBlob } from '../../shared/download';

const MAX_CV_SIZE = 5 * 1024 * 1024;

@Component({
  selector: 'app-profile',
  template: `
    <div class="page-header">
      <div>
        <h1>Profile</h1>
        <p class="muted">Your account details{{ auth.isJobSeeker() ? ' and CV' : '' }}.</p>
      </div>
    </div>

    <div class="grid grid-2">
      <section class="card stack">
        <div class="row">
          @if (auth.user()?.picture) {
            <img class="picture" [src]="auth.user()?.picture" alt="" />
          }
          <div>
            <h2>{{ auth.displayName() }}</h2>
            <div class="muted">{{ auth.email() }}</div>
          </div>
        </div>
        <div>
          <div class="muted small">Roles</div>
          <div class="row">
            @for (r of auth.roles(); track r) {
              <span class="chip chip-primary">{{ r }}</span>
            } @empty {
              <span class="muted small"
                >No role assigned yet. Ask an administrator to assign you a role in Auth0.</span
              >
            }
          </div>
        </div>
        <button class="btn btn-ghost" (click)="auth.logout()">Log out</button>
      </section>

      @if (auth.isJobSeeker()) {
        <section class="card stack">
          <h2>Your CV</h2>
          <p class="muted small">
            Upload your CV as a PDF (max 5 MB). It is attached to every application you send, and
            replaces any CV you uploaded before.
          </p>
          <label
            class="drop"
            [class.over]="dragOver()"
            (dragover)="$event.preventDefault(); dragOver.set(true)"
            (dragleave)="dragOver.set(false)"
            (drop)="onDrop($event)"
          >
            <input type="file" accept="application/pdf" hidden (change)="onPick($event)" />
            <strong>{{ busy() ? 'Uploading…' : 'Choose a PDF or drop it here' }}</strong>
            <span class="muted small">{{ fileName() || 'No file selected' }}</span>
          </label>
          <div class="row">
            <button class="btn btn-ghost" [disabled]="busy()" (click)="download()">
              Download my CV
            </button>
            <button class="btn btn-danger" [disabled]="busy()" (click)="remove()">Delete CV</button>
          </div>
        </section>
      }
    </div>
  `,
  styles: `
    .picture {
      width: 56px;
      height: 56px;
      border-radius: 50%;
    }
    .drop {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.25rem;
      padding: 2rem 1rem;
      border: 2px dashed var(--border);
      border-radius: 12px;
      cursor: pointer;
      text-align: center;
      transition:
        border-color 0.15s,
        background 0.15s;
      &:hover,
      &.over {
        border-color: var(--primary);
        background: var(--primary-50);
      }
    }
  `,
})
export class ProfilePage {
  protected auth = inject(AuthService);
  private cv = inject(CvApi);
  private toast = inject(ToastService);
  protected busy = signal(false);
  protected dragOver = signal(false);
  protected fileName = signal('');

  onPick(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.upload(file);
    input.value = '';
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.dragOver.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) this.upload(file);
  }

  private upload(file: File) {
    if (file.type !== 'application/pdf') {
      this.toast.error('Please upload a PDF file.');
      return;
    }
    if (file.size > MAX_CV_SIZE) {
      this.toast.error('The file is larger than 5 MB.');
      return;
    }
    this.fileName.set(file.name);
    this.busy.set(true);
    this.cv.upload(file).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.success('CV uploaded.');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(errorMessage(err, 'The CV could not be uploaded.'));
      },
    });
  }

  download() {
    this.busy.set(true);
    this.cv.downloadMine(this.auth.userId()).subscribe({
      next: (blob) => {
        this.busy.set(false);
        saveBlob(blob, 'cv.pdf');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(
          err.status === 404 ? 'You have not uploaded a CV yet.' : errorMessage(err),
        );
      },
    });
  }

  remove() {
    if (!confirm('Delete your CV?')) return;
    this.busy.set(true);
    this.cv.delete().subscribe({
      next: () => {
        this.busy.set(false);
        this.fileName.set('');
        this.toast.success('CV deleted.');
      },
      error: (err) => {
        this.busy.set(false);
        this.toast.error(errorMessage(err, 'The CV could not be deleted.'));
      },
    });
  }
}
