import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

export const CALL_STATUS = Object.freeze({
  WAITING: 'waiting',
  PICKED_UP: 'picked_up',
});

/**
 * A small callback-request store. When a file path is provided the queue is
 * persisted to disk as JSON; otherwise it is kept in memory (used by tests).
 */
export class CallStore {
  constructor(filePath = null) {
    this.filePath = filePath;
    this.calls = [];

    if (filePath && existsSync(filePath)) {
      try {
        const parsed = JSON.parse(readFileSync(filePath, 'utf8'));
        if (Array.isArray(parsed)) this.calls = parsed;
      } catch {
        // Corrupt or partial file: start from an empty queue rather than crash.
        this.calls = [];
      }
    }
  }

  persist() {
    if (!this.filePath) return;
    mkdirSync(dirname(this.filePath), { recursive: true });
    writeFileSync(this.filePath, `${JSON.stringify(this.calls, null, 2)}\n`);
  }

  list() {
    // Waiting calls first, then most recently created.
    return [...this.calls].sort((a, b) => {
      if (a.status !== b.status) return a.status === CALL_STATUS.WAITING ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }

  create({ name, phone, reason }) {
    const now = new Date().toISOString();
    const call = {
      id: randomUUID(),
      name: name.trim(),
      phone: phone.trim(),
      reason: (reason ?? '').trim(),
      status: CALL_STATUS.WAITING,
      createdAt: now,
      pickedUpAt: null,
    };
    this.calls.push(call);
    this.persist();
    return call;
  }

  pickup(id) {
    const call = this.calls.find((c) => c.id === id);
    if (!call) return null;
    call.status = CALL_STATUS.PICKED_UP;
    call.pickedUpAt = new Date().toISOString();
    this.persist();
    return call;
  }

  remove(id) {
    const index = this.calls.findIndex((c) => c.id === id);
    if (index === -1) return false;
    this.calls.splice(index, 1);
    this.persist();
    return true;
  }
}
