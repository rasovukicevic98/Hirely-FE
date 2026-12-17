import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService as Auth0Service } from '@auth0/auth0-angular';
import { catchError, filter, firstValueFrom, map, of, switchMap, take } from 'rxjs';
import { environment } from '../../environments/environment';
import { Role } from './models';
import { ToastService } from './toast';

const ROLES_CLAIM = 'https://hirely.com/claims/roles';
const EMAIL_CLAIM = 'https://hirely.com/claims/email';

interface AccessTokenClaims {
  sub?: string;
  [ROLES_CLAIM]?: string[];
  [EMAIL_CLAIM]?: string;
}

function decodeJwt(token: string): AccessTokenClaims {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(payload))));
  } catch {
    return {};
  }
}

export const isAuth0Configured = () => !!environment.auth0.domain && !!environment.auth0.clientId;

/**
 * Wraps Auth0. Login and registration happen on the Auth0 Universal Login page;
 * roles (admin / employer / jobseeker) come from the access token, exactly as the backend reads them.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private auth0 = inject(Auth0Service);
  private toast = inject(ToastService);

  readonly isLoading = toSignal(this.auth0.isLoading$, { initialValue: true });
  readonly isAuthenticated = toSignal(this.auth0.isAuthenticated$, { initialValue: false });
  readonly user = toSignal(this.auth0.user$, { initialValue: null });

  private claims = signal<AccessTokenClaims>({});
  /** True once the access token was read after login (roles are known). */
  readonly ready = signal(false);

  readonly userId = computed(() => this.claims().sub ?? this.user()?.sub ?? '');
  readonly email = computed(() => this.claims()[EMAIL_CLAIM] ?? this.user()?.email ?? '');
  readonly roles = computed(() =>
    (this.claims()[ROLES_CLAIM] ?? []).map((r) => r.toLowerCase() as Role),
  );
  readonly isAdmin = computed(() => this.roles().includes('admin'));
  readonly isEmployer = computed(() => this.roles().includes('employer'));
  readonly isJobSeeker = computed(() => this.roles().includes('jobseeker'));
  readonly displayName = computed(() => {
    const u = this.user();
    return u?.name || u?.nickname || this.email() || 'Account';
  });

  constructor() {
    this.auth0.isLoading$
      .pipe(
        filter((loading) => !loading),
        take(1),
        switchMap(() => this.auth0.isAuthenticated$),
        switchMap((authenticated) =>
          authenticated
            ? this.auth0.getAccessTokenSilently().pipe(
                map((token) => decodeJwt(token ?? '')),
                catchError(() => of<AccessTokenClaims>({})),
              )
            : of<AccessTokenClaims>({}),
        ),
      )
      .subscribe((claims) => {
        this.claims.set(claims);
        this.ready.set(true);
      });

    // Errors returned by Auth0 after the login redirect (e.g. ?error=access_denied).
    this.auth0.error$.subscribe((err: any) => {
      const description = err?.error_description || err?.message || 'Login failed.';
      this.toast.error(`Login failed: ${description}`);
    });
  }

  hasRole(...roles: Role[]): boolean {
    return roles.some((r) => this.roles().includes(r));
  }

  getAccessToken(): Promise<string> {
    return firstValueFrom(this.auth0.getAccessTokenSilently()).then((t) => t ?? '');
  }

  login(returnTo = window.location.pathname): void {
    if (!this.ensureConfigured()) return;
    this.auth0.loginWithRedirect({ appState: { target: returnTo } });
  }

  register(returnTo = '/'): void {
    if (!this.ensureConfigured()) return;
    this.auth0.loginWithRedirect({
      appState: { target: returnTo },
      authorizationParams: { screen_hint: 'signup' },
    });
  }

  private ensureConfigured(): boolean {
    if (isAuth0Configured()) return true;
    alert('Login is not configured: create public/config.json from public/config.example.json.');
    return false;
  }

  logout(): void {
    this.auth0.logout({ logoutParams: { returnTo: window.location.origin } });
  }

  /** Resolves when Auth0 finished loading and roles are known. */
  whenReady(): Promise<void> {
    if (this.ready()) return Promise.resolve();
    return new Promise((resolve) => {
      const check = setInterval(() => {
        if (this.ready()) {
          clearInterval(check);
          resolve();
        }
      }, 25);
    });
  }
}

/** Route guard: requires login and (optionally) one of the given roles, read from route data `roles`. */
export const roleGuard: CanActivateFn = async (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenReady();
  if (!auth.isAuthenticated()) {
    auth.login(state.url);
    return false;
  }
  const roles = (route.data?.['roles'] as Role[] | undefined) ?? [];
  if (roles.length && !auth.hasRole(...roles)) {
    return router.createUrlTree(['/forbidden']);
  }
  return true;
};

/**
 * Adds the Auth0 access token to backend calls when the user is logged in.
 * Anonymous visitors call the public endpoints without a token (and without waiting for Auth0).
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const isBackendCall =
    req.url.startsWith(`${environment.apiUrl}/api/`) ||
    req.url.startsWith(`${environment.apiUrl}/hubs/`);
  if (!isBackendCall) return next(req);

  const auth0 = inject(Auth0Service);
  return auth0.isLoading$.pipe(
    filter((loading) => !loading),
    take(1),
    switchMap(() => auth0.isAuthenticated$.pipe(take(1))),
    switchMap((authenticated) =>
      authenticated
        ? auth0.getAccessTokenSilently().pipe(
            take(1),
            map((token) =>
              token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req,
            ),
            catchError(() => of(req)),
          )
        : of(req),
    ),
    switchMap((request) => next(request)),
  );
};
