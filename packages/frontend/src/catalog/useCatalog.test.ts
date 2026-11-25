import { describe, expect, test } from 'bun:test';
import type { Customer } from '@dreck/shared/api/customers';
import type { Project } from '@dreck/shared/api/projects';
import { buildCatalog } from './useCatalog';

const customer = { id: 1, name: 'ACME', archived: false } as Customer;
const project = (id: number, extra: Partial<Project> = {}): Project =>
  ({ id, customerId: 1, name: `P${id}`, archived: false, tasks: [], ...extra }) as Project;

describe('buildCatalog', () => {
  test('T-FE-LOCK-01 locked Projects are not selectable but stay in the lookups', () => {
    const catalog = buildCatalog([customer], [project(1), project(2, { locked: true })]);
    expect(catalog.selectable.flatMap((g) => g.projects.map((p) => p.id))).toEqual([1]);
    expect(catalog.project(2)?.locked).toBe(true);
    expect(catalog.isLocked(2)).toBe(true);
    expect(catalog.isLocked(1)).toBe(false);
    expect(catalog.isLocked(99)).toBe(false);
  });

  test('T-FE-LOCK-02 a Customer with only locked Projects is not selectable', () => {
    const catalog = buildCatalog([customer], [project(2, { locked: true })]);
    expect(catalog.selectable).toEqual([]);
  });
});
