import express from 'express';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const PHONE_RE = /^[+()\-\s\d]{7,20}$/;

/**
 * Build the Express application around a given CallStore instance.
 * Keeping the store injectable lets tests run against an in-memory queue.
 */
export function createApp(store) {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'pidkup-call' });
  });

  app.get('/api/calls', (_req, res) => {
    res.json(store.list());
  });

  app.post('/api/calls', (req, res) => {
    const { name, phone, reason } = req.body ?? {};

    if (typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ error: 'name is required' });
    }
    if (typeof phone !== 'string' || !PHONE_RE.test(phone.trim())) {
      return res.status(400).json({ error: 'a valid phone number is required' });
    }

    const call = store.create({ name, phone, reason });
    res.status(201).json(call);
  });

  app.post('/api/calls/:id/pickup', (req, res) => {
    const call = store.pickup(req.params.id);
    if (!call) return res.status(404).json({ error: 'call not found' });
    res.json(call);
  });

  app.delete('/api/calls/:id', (req, res) => {
    const removed = store.remove(req.params.id);
    if (!removed) return res.status(404).json({ error: 'call not found' });
    res.status(204).end();
  });

  const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
  app.use(express.static(publicDir));

  return app;
}
