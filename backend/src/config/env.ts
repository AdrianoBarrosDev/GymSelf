import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export const env = {
  port: Number(process.env.PORT ?? 3001),
  jwtSecret: process.env.JWT_SECRET ?? 'gymself-local-dev-secret-change-in-prod',
  dbPath: process.env.DB_PATH ?? path.resolve(process.cwd(), 'data', 'gymself.sqlite'),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
};
