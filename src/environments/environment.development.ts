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
    domain: 'dev-jj02owt6p682svj3.us.auth0.com',
    clientId: 'YOUR_AUTH0_SPA_CLIENT_ID',
    audience: 'https://hirely.com/api',
  },
};
