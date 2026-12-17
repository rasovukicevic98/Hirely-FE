#!/usr/bin/env node
/**
 * Seeds the default Hirely users into Auth0 (Hirely has no users table: identities and roles live in Auth0).
 *
 * Creates (if missing) the roles admin / employer / jobseeker and one user per role:
 *   admin@hirely.test      -> admin
 *   employer@hirely.test   -> employer
 *   jobseeker@hirely.test  -> jobseeker
 *
 * Requirements: a Machine-to-Machine application in Auth0, authorized for the Auth0 Management API with
 * the scopes read:users, create:users, read:roles, create:roles, update:users.
 *
 * Usage (PowerShell):
 *   $env:AUTH0_DOMAIN="<your-tenant>.us.auth0.com"
 *   $env:AUTH0_M2M_CLIENT_ID="..."
 *   $env:AUTH0_M2M_CLIENT_SECRET="..."
 *   $env:SEED_PASSWORD="<a strong password for the test users>"
 *   node scripts/seed-auth0-users.mjs
 */

const {
  AUTH0_DOMAIN,
  AUTH0_M2M_CLIENT_ID,
  AUTH0_M2M_CLIENT_SECRET,
  AUTH0_CONNECTION = 'Username-Password-Authentication',
  SEED_PASSWORD,
} = process.env;

const USERS = [
  { email: 'admin@hirely.test', name: 'Hirely Admin', role: 'admin' },
  { email: 'employer@hirely.test', name: 'Hirely Employer', role: 'employer' },
  { email: 'jobseeker@hirely.test', name: 'Hirely Job Seeker', role: 'jobseeker' },
];

const ROLE_DESCRIPTIONS = {
  admin: 'Hirely administrator',
  employer: 'Posts jobs and reviews applications',
  jobseeker: 'Applies to jobs',
};

function fail(message) {
  console.error(`✖ ${message}`);
  process.exit(1);
}

if (!AUTH0_DOMAIN) fail('Set AUTH0_DOMAIN.');
if (!AUTH0_M2M_CLIENT_ID || !AUTH0_M2M_CLIENT_SECRET)
  fail('Set AUTH0_M2M_CLIENT_ID and AUTH0_M2M_CLIENT_SECRET.');
if (!SEED_PASSWORD) fail('Set SEED_PASSWORD (the password every seeded user gets).');

const base = `https://${AUTH0_DOMAIN}`;

async function getManagementToken() {
  const res = await fetch(`${base}/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: AUTH0_M2M_CLIENT_ID,
      client_secret: AUTH0_M2M_CLIENT_SECRET,
      audience: `${base}/api/v2/`,
    }),
  });
  if (!res.ok) fail(`Could not get a Management API token: ${res.status} ${await res.text()}`);
  return (await res.json()).access_token;
}

const token = await getManagementToken();

async function api(method, path, body) {
  const res = await fetch(`${base}/api/v2${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

// 1. Roles
const existingRoles = await api('GET', '/roles?per_page=100');
const roleIds = {};
for (const name of Object.keys(ROLE_DESCRIPTIONS)) {
  let role = existingRoles.find((r) => r.name.toLowerCase() === name);
  if (!role) {
    role = await api('POST', '/roles', { name, description: ROLE_DESCRIPTIONS[name] });
    console.log(`+ role ${name}`);
  } else {
    console.log(`= role ${name} already exists`);
  }
  roleIds[name] = role.id;
}

// 2. Users + role assignment
for (const u of USERS) {
  const found = await api('GET', `/users-by-email?email=${encodeURIComponent(u.email)}`);
  let user = found[0];
  if (!user) {
    user = await api('POST', '/users', {
      connection: AUTH0_CONNECTION,
      email: u.email,
      name: u.name,
      password: SEED_PASSWORD,
      email_verified: true,
    });
    console.log(`+ user ${u.email}`);
  } else {
    console.log(`= user ${u.email} already exists`);
  }
  await api('POST', `/users/${encodeURIComponent(user.user_id)}/roles`, {
    roles: [roleIds[u.role]],
  });
  console.log(`  role ${u.role} assigned`);
}

console.log(
  '\n✔ Done. Log in to the app with any of the users above and the SEED_PASSWORD you chose.',
);
