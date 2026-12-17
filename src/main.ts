import { loadRuntimeConfig } from './runtime-config';

// The app (and Auth0) is loaded only after config.json is read, so they see the real settings.
loadRuntimeConfig()
  .then(async () => {
    const [{ bootstrapApplication }, { appConfig }, { App }] = await Promise.all([
      import('@angular/platform-browser'),
      import('./app/app.config'),
      import('./app/app'),
    ]);
    await bootstrapApplication(App, appConfig);
  })
  .catch((err) => console.error(err));
