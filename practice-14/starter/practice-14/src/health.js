import { Router } from 'express';

export function createHealthRouter({
  store,
  releaseVersion = '0.0.0-local',
  isShuttingDown = () => false,
} = {}) {
  const router = Router({ caseSensitive: true });

  router.get('/live', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  router.get('/ready', async (req, res) => {
    if (typeof isShuttingDown === 'function' && isShuttingDown()) {
      return res.status(503).json({ status: 'not_ready', version: releaseVersion });
    }

    try {
      const alive = await store.ping();
      if (!alive) {
        return res.status(503).json({ status: 'not_ready', version: releaseVersion });
      }
      return res.status(200).json({ status: 'ready', version: releaseVersion });
    } catch {
      return res.status(503).json({ status: 'not_ready', version: releaseVersion });
    }
  });

  return router;
}
