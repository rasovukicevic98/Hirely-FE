import { AppEnvironment } from './environment.model';

/**
 * Local development configuration.
 * `apiUrl` is empty: requests go to the Angular dev server, which forwards them
 * to the backend services through proxy.conf.json (no CORS issues).
 */
export const environment: AppEnvironment = {
  production: false,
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
