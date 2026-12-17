import { AppEnvironment } from './environment.model';

/**
 * Production configuration.
 * `apiUrl` is the public URL of the Hirely API gateway (no trailing slash).
 */
export const environment: AppEnvironment = {
  production: true,
  apiUrl: '',
  api: {
    jobPost: '/api/v1/jobpost',
    jobApplication: '/api/v1/jobapplication',
    company: '/api/v1/company',
    technology: '/api/v1/technology',
    user: '/api/v1/user',
    notificationsHub: '/hubs/notifications',
  },
  auth0: {
    // domain and clientId come from public/config.json (not committed), see README.
    domain: '',
    clientId: '',
    audience: 'https://api.hirely',
  },
};
