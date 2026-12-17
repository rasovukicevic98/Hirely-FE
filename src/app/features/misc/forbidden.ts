import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink],
  template: `
    <div class="card empty">
      <h1>Not allowed</h1>
      <p>Your account does not have access to this page.</p>
      <a class="btn btn-primary" routerLink="/">Go home</a>
    </div>
  `,
})
export class ForbiddenPage {}
