// Writes public/config.json from environment variables, so the Auth0 settings
// and the API address never have to be committed. Netlify runs this before the
// build (see netlify.toml); set the variables in Site configuration →
// Environment variables.
//
//   AUTH0_DOMAIN     e.g. your-tenant.us.auth0.com   (required)
//   AUTH0_CLIENT_ID  the Auth0 SPA application's client ID  (required)
//   AUTH0_AUDIENCE   defaults to https://api.hirely
//   API_URL          the public backend gateway, e.g. https://api.example.com
//                    (empty = same origin as the site)
//
// Locally, without these variables, an existing public/config.json is left alone.

import { existsSync, writeFileSync } from 'node:fs';

const target = new URL('../public/config.json', import.meta.url);
const env = process.env;
const onNetlify = env.NETLIFY === 'true';

const missing = ['AUTH0_DOMAIN', 'AUTH0_CLIENT_ID'].filter((name) => !env[name]);

if (missing.length) {
  if (onNetlify) {
    console.error(`Missing environment variables: ${missing.join(', ')}. Add them in Netlify.`);
    process.exit(1);
  }
  if (existsSync(target)) {
    console.log('public/config.json already exists, leaving it unchanged.');
    process.exit(0);
  }
  console.warn(
    `public/config.json not written (missing ${missing.join(', ')}): login will be disabled.`,
  );
  process.exit(0);
}

const config = {
  apiUrl: (env.API_URL ?? '').replace(/\/+$/, ''),
  auth0: {
    domain: env.AUTH0_DOMAIN,
    clientId: env.AUTH0_CLIENT_ID,
    audience: env.AUTH0_AUDIENCE || 'https://api.hirely',
  },
};

writeFileSync(target, JSON.stringify(config, null, 2) + '\n');
console.log(`Wrote public/config.json (apiUrl: "${config.apiUrl || '(same origin)'}").`);
