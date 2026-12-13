# TypeScript on Node

## CLAUDE.md stack rules
- `strict: true` in tsconfig. No `any` without a comment that says why.
- `npm test` runs Vitest and then Cucumber.js (`vitest run && cucumber-js`), so one command proves both.
- Features live in features/, step definitions in features/steps/, unit tests next to the code as `*.test.ts`.
- ES modules only. Node version pinned in .nvmrc.

## Golden example
```ts
export interface ItemStore {
  add(name: string, signal: AbortSignal): Promise<Item>;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export class ItemService {
  constructor(private readonly store: ItemStore, private readonly log: Logger) {}

  async create(name: string, signal: AbortSignal): Promise<Result<Item>> {
    if (!name.trim()) {
      return { ok: false, error: 'Name is required.' };
    }
    const item = await this.store.add(name, signal);
    this.log.info({ itemId: item.id }, 'Created item');
    return { ok: true, value: item };
  }
}
```
