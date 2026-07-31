import { PrismaClient } from '@prisma/client';
import path from 'path';
import { app } from 'electron';

function getDatabasePath(): string {
  if (!app || !app.isPackaged) {
    // Development mode
    return path.join(process.cwd(), 'db', 'AccionarioDB');
  }
  // Production mode: database stored in app userData or root directory
  return path.join(app.getPath('userData'), 'AccionarioDB');
}

const dbPath = getDatabasePath();

export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: `file:${dbPath}`
    }
  }
});
