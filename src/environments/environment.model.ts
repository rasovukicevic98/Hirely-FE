export interface AppEnvironment {
  production: boolean;
  /** Base URL of the backend (gateway). Empty string = same origin / dev proxy. */
  apiUrl: string;
  /** Path of every backend service, appended to apiUrl. */
  api: {
    jobPost: string;
    jobApplication: string;
    company: string;
    technology: string;
    user: string;
    notificationsHub: string;
  };
  auth0: {
    domain: string;
    clientId: string;
    audience: string;
  };
}
