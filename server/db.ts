import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { WishlistItem, NotificationAlert } from '../src/types';

export interface UserState { wishlist: WishlistItem[]; notifications: NotificationAlert[]; seeded: boolean }

const empty = (): UserState => ({ wishlist: [], notifications: [], seeded: false });

export class Db {
  private data: Record<string, UserState> | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private path: string) {}

  private async load() {
    if (!this.data) {
      try { this.data = JSON.parse(await readFile(this.path, 'utf8')); } catch { this.data = {}; }
    }
    return this.data!;
  }

  async get(userId: string): Promise<UserState> {
    const d = await this.load();
    return structuredClone(d[userId] ?? empty());
  }

  // Serialised: each update runs after the previous one finishes and saves atomically.
  update(userId: string, fn: (s: UserState) => UserState | void): Promise<UserState> {
    const run = async () => {
      const d = await this.load();
      const cur = structuredClone(d[userId] ?? empty());
      const next = fn(cur) ?? cur;
      d[userId] = next;
      await mkdir(dirname(this.path), { recursive: true });
      const tmp = `${this.path}.tmp`;
      await writeFile(tmp, JSON.stringify(d));
      await rename(tmp, this.path);
      return structuredClone(next);
    };
    const p = this.queue.then(run);
    this.queue = p.catch(() => {});
    return p;
  }
}
