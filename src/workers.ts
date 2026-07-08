import 'dotenv/config';
import { ensureRedisAvailable } from './queue/connection';

console.log('🎧 Worker de procesamiento de audio iniciado...');

(async () => {
  const redisReady = await ensureRedisAvailable();
  if (!redisReady) {
    console.warn('Redis no disponible; el worker queda en modo degradado y no procesará jobs.');
    process.exit(0);
  }
})();

process.on('SIGTERM', () => {
  console.log('Cerrando worker gracefully...');
  process.exit(0);
});