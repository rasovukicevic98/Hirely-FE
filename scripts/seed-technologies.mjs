#!/usr/bin/env node
/**
 * Seeds a default list of technologies through the Technology API (POST /api/v1/technology),
 * so employers can tag job posts right away. Existing names are skipped.
 *
 * Usage (PowerShell):
 *   $env:TECHNOLOGY_API="http://localhost:5004/api/v1/technology"   # default
 *   node scripts/seed-technologies.mjs
 */

const API = process.env.TECHNOLOGY_API ?? 'http://localhost:5004/api/v1/technology';

const TECHNOLOGIES = [
  'C#',
  '.NET',
  'ASP.NET Core',
  'Entity Framework',
  'SQL Server',
  'PostgreSQL',
  'MongoDB',
  'Redis',
  'JavaScript',
  'TypeScript',
  'Angular',
  'React',
  'Vue',
  'Node.js',
  'HTML',
  'CSS',
  'Java',
  'Spring Boot',
  'Python',
  'Django',
  'Go',
  'PHP',
  'Laravel',
  'Kotlin',
  'Swift',
  'Flutter',
  'Docker',
  'Kubernetes',
  'Azure',
  'AWS',
  'Git',
  'RabbitMQ',
  'Figma',
  'QA Automation',
];

const res = await fetch(API);
if (!res.ok) {
  console.error(`✖ Could not read technologies from ${API}: ${res.status}`);
  process.exit(1);
}
const existing = new Set((await res.json()).map((t) => t.name.toLowerCase()));

for (const name of TECHNOLOGIES) {
  if (existing.has(name.toLowerCase())) {
    console.log(`= ${name}`);
    continue;
  }
  const r = await fetch(API, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  console.log(r.ok ? `+ ${name}` : `✖ ${name}: ${r.status} ${await r.text()}`);
}
