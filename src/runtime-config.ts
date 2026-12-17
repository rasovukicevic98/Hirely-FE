import { environment } from './environments/environment';

/**
 * Settings that are not committed to git: they are read at startup from /config.json
 * (public/config.json locally, written by the deployment in production).
 * Copy public/config.example.json to public/config.json and fill it in.
 */
interface RuntimeConfig {
  apiUrl?: string;
  auth0?: Partial<typeof environment.auth0>;
}

export async function loadRuntimeConfig(): Promise<void> {
  try {
    const res = await fetch('config.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const config: RuntimeConfig = await res.json();
    if (config.apiUrl !== undefined) environment.apiUrl = config.apiUrl;
    Object.assign(environment.auth0, config.auth0 ?? {});
  } catch (err) {
    console.warn('config.json could not be loaded: Auth0 login is disabled.', err);
  }
}
