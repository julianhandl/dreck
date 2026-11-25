import type { Customer } from '@dreck/shared/api/customers';
import type { Project } from '@dreck/shared/api/projects';
import type { Task } from '@dreck/shared/api/tasks';
import { combineQueries, type QueryState, useQuery } from '@/api/useQuery';

export type CustomerGroup = { customer: Customer; projects: Project[] };

/** Customers and Projects with lookups; both lists come sorted by name from the API. */
export type Catalog = {
  customers: Customer[];
  projects: Project[];
  customerOf: (project: Project) => Customer | undefined;
  project: (id: number) => Project | undefined;
  /** The Project is locked for the user: own Time Entries and Expenses there are read-only (E40). */
  isLocked: (projectId: number) => boolean;
  /** Task by id, from any Project. */
  task: (id: number | null) => Task | undefined;
  /** Every Customer with its Projects, Archived included. */
  groups: CustomerGroup[];
  /** Projects that can be picked: neither they nor their Customer are Archived, none is locked (E40). */
  selectable: CustomerGroup[];
};

/** Loads Customers and Projects, e.g. for pickers and names in lists. */
export function useCatalog(): QueryState<Catalog> {
  const state = combineQueries(
    useQuery<Customer[]>('/customers'),
    useQuery<Project[]>('/projects'),
  );
  if (state.status !== 'ready') return state;
  const [customers, projects] = state.data;
  return { status: 'ready', data: buildCatalog(customers, projects) };
}

/** Lookups and groupings over the two lists. */
export function buildCatalog(customers: Customer[], projects: Project[]): Catalog {
  const customerById = new Map(customers.map((c) => [c.id, c]));
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const taskById = new Map(projects.flatMap((p) => p.tasks.map((t) => [t.id, t] as const)));
  const groups = customers.map((customer) => ({
    customer,
    projects: projects.filter((p) => p.customerId === customer.id),
  }));
  const selectable = groups
    .filter((group) => !group.customer.archived)
    .map((group) => ({
      ...group,
      projects: group.projects.filter((p) => !p.archived && !p.locked),
    }))
    .filter((group) => group.projects.length > 0);

  return {
    customers,
    projects,
    customerOf: (project) => customerById.get(project.customerId),
    project: (id) => projectById.get(id),
    isLocked: (id) => projectById.get(id)?.locked === true,
    task: (id) => (id === null ? undefined : taskById.get(id)),
    groups,
    selectable,
  };
}
