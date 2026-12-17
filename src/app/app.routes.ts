import { Routes } from '@angular/router';
import { roleGuard } from './core/auth';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home').then((m) => m.HomePage),
    title: 'Hirely',
  },
  {
    path: 'jobs',
    loadComponent: () => import('./features/jobs/job-list').then((m) => m.JobListPage),
    title: 'Jobs · Hirely',
  },
  {
    path: 'jobs/new',
    loadComponent: () => import('./features/jobs/job-form').then((m) => m.JobFormPage),
    canActivate: [roleGuard],
    data: { roles: ['employer', 'admin'] },
    title: 'Post a job · Hirely',
  },
  {
    path: 'jobs/:id',
    loadComponent: () => import('./features/jobs/job-detail').then((m) => m.JobDetailPage),
    title: 'Job · Hirely',
  },
  {
    path: 'jobs/:id/edit',
    loadComponent: () => import('./features/jobs/job-form').then((m) => m.JobFormPage),
    canActivate: [roleGuard],
    data: { roles: ['employer', 'admin'] },
    title: 'Edit job · Hirely',
  },
  {
    path: 'jobs/:id/applications',
    loadComponent: () =>
      import('./features/employer/job-applications').then((m) => m.JobApplicationsPage),
    canActivate: [roleGuard],
    data: { roles: ['employer', 'admin'] },
    title: 'Applicants · Hirely',
  },
  {
    path: 'companies',
    loadComponent: () => import('./features/companies/company-list').then((m) => m.CompanyListPage),
    title: 'Companies · Hirely',
  },
  {
    path: 'companies/:id',
    loadComponent: () =>
      import('./features/companies/company-detail').then((m) => m.CompanyDetailPage),
    title: 'Company · Hirely',
  },
  {
    path: 'employer',
    loadComponent: () =>
      import('./features/employer/dashboard').then((m) => m.EmployerDashboardPage),
    canActivate: [roleGuard],
    data: { roles: ['employer', 'admin'] },
    title: 'Employer dashboard · Hirely',
  },
  {
    path: 'my-applications',
    loadComponent: () =>
      import('./features/jobseeker/my-applications').then((m) => m.MyApplicationsPage),
    canActivate: [roleGuard],
    data: { roles: ['jobseeker'] },
    title: 'My applications · Hirely',
  },
  {
    path: 'profile',
    loadComponent: () => import('./features/profile/profile').then((m) => m.ProfilePage),
    canActivate: [roleGuard],
    title: 'Profile · Hirely',
  },
  {
    path: 'admin',
    loadComponent: () => import('./features/admin/admin').then((m) => m.AdminPage),
    canActivate: [roleGuard],
    data: { roles: ['admin'] },
    title: 'Admin · Hirely',
  },
  {
    path: 'forbidden',
    loadComponent: () => import('./features/misc/forbidden').then((m) => m.ForbiddenPage),
    title: 'Not allowed · Hirely',
  },
  {
    path: '**',
    loadComponent: () => import('./features/misc/not-found').then((m) => m.NotFoundPage),
    title: 'Not found · Hirely',
  },
];
