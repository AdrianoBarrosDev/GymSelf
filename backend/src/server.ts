import { env } from './config/env.js';
import { initializeSchema } from './db/schema.js';
import { seedGlobalAchievements } from './db/seed.js';
import { createApp } from './app.js';

initializeSchema();
seedGlobalAchievements();

const app = createApp();

app.listen(env.port, () => {
  console.log(`GymSelf API running at http://localhost:${env.port}`);
});
