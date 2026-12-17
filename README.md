# Hirely – Frontend

Angular 21 frontend for [Hirely](https://github.com/rasovukicevic98/Hirely), a job board built from .NET microservices.

## Features

| Who | What |
| --- | --- |
| Everyone | Browse jobs with keyword search, technology filter, sorting (newest / expiring soon) and pagination; job details; companies and their open positions |
| Account | Log in and sign up through Auth0 Universal Login; roles come from the access token |
| Job seeker | Apply to a job (with a cover letter when the job requires one); upload, download and delete a CV (PDF); track the status of every application |
| Employer | Create, edit and delete companies; create and edit job posts; deactivate and reactivate them; see applicants, open their CV and accept or reject them with a message (the candidate is emailed) |
| Admin | Add technologies; manage all companies and restore deleted ones |
| Real time | Notifications over SignalR: "you applied" for job seekers and "new application" for employers |

## Backend endpoints used

| Service | Endpoints |
| --- | --- |
| JobPost `/api/v1/jobpost` | `GET /` (page, pageSize, search, technologyIds, sortBy) · `GET /{id}` · `POST /` · `PUT /{id}` · `DELETE /{id}` · `POST /{id}/reactivate` · `GET /mine` · `GET /{id}/applications` |
| JobApplication `/api/v1/jobapplication` | `POST /{jobPostId}` · `GET /` (mine) · `GET /{id}` · `POST /{id}/status` · `GET /by-jobpost/{id}` · hub `/hubs/notifications` |
| Company `/api/v1/company` | `GET /` · `GET /{id}` · `GET /mine` · `POST /` · `PUT /{id}` · `DELETE /{id}` · `POST /{id}/enable` |
| Technology `/api/v1/technology` | `GET /` · `POST /` |
| User `/api/v1/user` | `POST /cv` · `DELETE /cv` · `GET /me/cv` · `GET /{id}/cv` |

## Setup

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Auth0: in `src/environments/environment.development.ts` (and `environment.ts` for production), set `auth0.clientId` to the Client ID of a **Single Page Application** in the Auth0 tenant. In that application, add `http://localhost:3000` to *Allowed Callback URLs*, *Allowed Logout URLs* and *Allowed Web Origins*.
3. Roles must be in the access token under the claim `https://hirely.com/claims/roles`, and the email under `https://hirely.com/claims/email` (that is what the backend reads). If the tenant does not do this yet, add a post-login Action:
   ```js
   exports.onExecutePostLogin = async (event, api) => {
     const roles = event.authorization?.roles ?? [];
     api.accessToken.setCustomClaim('https://hirely.com/claims/roles', roles);
     api.accessToken.setCustomClaim('https://hirely.com/claims/email', event.user.email);
     api.idToken.setCustomClaim('https://hirely.com/claims/roles', roles);
   };
   ```
4. Start the backend (`docker compose up` in the backend repo), then the frontend:
   ```powershell
   npm start
   ```
   The app runs on http://localhost:3000. The dev server forwards `/api/v1/*` and `/hubs/*` to the services on ports 5001–5006 (see `proxy.conf.json`), so there are no CORS problems.

## Default data

Users are not stored in the Hirely database: they live in Auth0. To create one test user per role (`admin@hirely.test`, `employer@hirely.test`, `jobseeker@hirely.test`), create an Auth0 Machine-to-Machine application with access to the Management API (scopes `read:users create:users update:users read:roles create:roles`) and run:

```powershell
$env:AUTH0_M2M_CLIENT_ID="..."; $env:AUTH0_M2M_CLIENT_SECRET="..."; $env:SEED_PASSWORD="..."; npm run seed:users
```

To add a starter list of technologies (used to tag job posts), with the backend running:

```powershell
npm run seed:technologies
```

## Production

Set `apiUrl` in `src/environments/environment.ts` to the gateway URL and adjust the `api` paths to the gateway routes, then:

```powershell
npm run build
```
