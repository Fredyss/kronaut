import { join } from 'node:path';

export const exportsDirIn = (dataDir: string): string => join(dataDir, 'exports');
