import { seedDatabase } from '@/database/seed';
import { logger } from './logger';

export async function connectDatabase(): Promise<void> {
  seedDatabase();
  logger.info('JSON database initialized and seeded');
}

export default connectDatabase;
