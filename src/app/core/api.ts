import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  APPLICATION_STATUSES,
  ApplicationStatus,
  Company,
  CompanyRequest,
  CreateJobPostRequest,
  JobApplication,
  JobPost,
  JobPostQuery,
  PaginatedList,
  Technology,
  UpdateJobPostRequest,
  normalizeApplication,
  normalizeJobPost,
} from './models';

export const apiUrl = (service: keyof typeof environment.api) =>
  `${environment.apiUrl}${environment.api[service]}`;

function jobPostParams(q: JobPostQuery): HttpParams {
  let params = new HttpParams();
  if (q.page) params = params.set('page', q.page);
  if (q.pageSize) params = params.set('pageSize', q.pageSize);
  if (q.search?.trim()) params = params.set('search', q.search.trim());
  if (q.sortBy === 'expiring') params = params.set('sortBy', 'expiring');
  for (const id of q.technologyIds ?? []) params = params.append('technologyIds', id);
  return params;
}

const mapPage = (page: PaginatedList<any>): PaginatedList<JobPost> => ({
  ...page,
  items: (page.items ?? []).map(normalizeJobPost),
});

@Injectable({ providedIn: 'root' })
export class JobPostApi {
  private http = inject(HttpClient);
  private base = apiUrl('jobPost');

  list(q: JobPostQuery): Observable<PaginatedList<JobPost>> {
    return this.http
      .get<PaginatedList<any>>(this.base, { params: jobPostParams(q) })
      .pipe(map(mapPage));
  }

  mine(q: JobPostQuery): Observable<PaginatedList<JobPost>> {
    return this.http
      .get<PaginatedList<any>>(`${this.base}/mine`, { params: jobPostParams(q) })
      .pipe(map(mapPage));
  }

  get(id: string): Observable<JobPost> {
    return this.http.get<any>(`${this.base}/${id}`).pipe(map(normalizeJobPost));
  }

  create(body: CreateJobPostRequest): Observable<unknown> {
    return this.http.post(this.base, body);
  }

  update(id: string, body: UpdateJobPostRequest): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, body);
  }

  /** Soft delete: the backend marks the post as inactive. */
  deactivate(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }

  reactivate(id: string): Observable<unknown> {
    return this.http.post(`${this.base}/${id}/reactivate`, {});
  }

  applications(id: string): Observable<JobApplication[]> {
    return this.http
      .get<any[]>(`${this.base}/${id}/applications`)
      .pipe(map((list) => (list ?? []).map(normalizeApplication)));
  }
}

@Injectable({ providedIn: 'root' })
export class JobApplicationApi {
  private http = inject(HttpClient);
  private base = apiUrl('jobApplication');

  apply(jobPostId: string, coverLetter: string | null): Observable<unknown> {
    return this.http.post(`${this.base}/${jobPostId}`, { coverLetter });
  }

  /** Applications of the logged-in job seeker. */
  mine(): Observable<JobApplication[]> {
    return this.http
      .get<any[]>(this.base)
      .pipe(map((list) => (list ?? []).map(normalizeApplication)));
  }

  get(id: string): Observable<JobApplication> {
    return this.http.get<any>(`${this.base}/${id}`).pipe(map(normalizeApplication));
  }

  byJobPost(jobPostId: string): Observable<JobApplication[]> {
    return this.http
      .get<any[]>(`${this.base}/by-jobpost/${jobPostId}`)
      .pipe(map((list) => (list ?? []).map(normalizeApplication)));
  }

  updateStatus(id: string, status: ApplicationStatus, message: string): Observable<unknown> {
    return this.http.post(`${this.base}/${id}/status`, {
      status: APPLICATION_STATUSES.indexOf(status),
      message,
    });
  }
}

@Injectable({ providedIn: 'root' })
export class CompanyApi {
  private http = inject(HttpClient);
  private base = apiUrl('company');

  list(page = 1, pageSize = 10, search = ''): Observable<PaginatedList<Company>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (search.trim()) params = params.set('search', search.trim());
    return this.http.get<PaginatedList<Company>>(this.base, { params });
  }

  mine(): Observable<Company[]> {
    return this.http.get<Company[]>(`${this.base}/mine`);
  }

  get(id: string): Observable<Company> {
    return this.http.get<Company>(`${this.base}/${id}`);
  }

  create(body: CompanyRequest): Observable<unknown> {
    return this.http.post(this.base, body);
  }

  update(id: string, body: CompanyRequest): Observable<unknown> {
    return this.http.put(`${this.base}/${id}`, body);
  }

  delete(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/${id}`);
  }

  enable(id: string): Observable<unknown> {
    return this.http.post(`${this.base}/${id}/enable/`, {});
  }
}

@Injectable({ providedIn: 'root' })
export class TechnologyApi {
  private http = inject(HttpClient);
  private base = apiUrl('technology');
  private cache$?: Observable<Technology[]>;

  /** All technologies, cached for the session (call refresh() after creating one). */
  all(): Observable<Technology[]> {
    this.cache$ ??= this.http.get<Technology[]>(this.base).pipe(
      map((list) => [...(list ?? [])].sort((a, b) => a.name.localeCompare(b.name))),
      shareReplay(1),
    );
    return this.cache$;
  }

  refresh(): void {
    this.cache$ = undefined;
  }

  create(name: string): Observable<unknown> {
    return this.http.post(this.base, { name });
  }
}

@Injectable({ providedIn: 'root' })
export class CvApi {
  private http = inject(HttpClient);
  private base = apiUrl('user');

  upload(file: File): Observable<string> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post(`${this.base}/cv`, form, { responseType: 'text' });
  }

  delete(): Observable<unknown> {
    return this.http.delete(`${this.base}/cv`, { responseType: 'text' });
  }

  /** The backend expects the user's own id as the `id` query parameter. */
  downloadMine(userId: string): Observable<Blob> {
    return this.http.get(`${this.base}/me/cv`, { params: { id: userId }, responseType: 'blob' });
  }

  downloadForUser(userId: string): Observable<Blob> {
    return this.http.get(`${this.base}/${encodeURIComponent(userId)}/cv`, { responseType: 'blob' });
  }
}

/** Turns any backend error (ProblemDetails, validation errors, plain text) into a readable message. */
export function errorMessage(
  err: any,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (!err) return fallback;
  const body = err.error;
  const emptyBody =
    body == null || body === '' || (typeof Blob !== 'undefined' && body instanceof Blob);
  if (
    err.status === 0 ||
    [502, 503, 504].includes(err.status) ||
    (err.status === 500 && emptyBody)
  ) {
    return 'The server is not reachable. Is the backend running?';
  }
  if (err.status === 401) return 'Your session has expired. Please log in again.';
  if (err.status === 403) return 'You are not allowed to do this.';
  if (typeof body === 'string' && body.trim()) {
    try {
      return errorMessage({ ...err, error: JSON.parse(body) }, fallback);
    } catch {
      return body;
    }
  }
  if (body?.errors && typeof body.errors === 'object') {
    const messages = Object.values(body.errors).flat() as string[];
    if (messages.length) return messages.join(' ');
  }
  return body?.detail || body?.message || body?.title || fallback;
}
