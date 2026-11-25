import type { Permission } from '@dreck/shared/access';
import type { ReactElement, ReactNode } from 'react';
import { Outlet } from 'react-router';
import { useSession } from '@/features/session/useSession';
import { NotFoundPage } from './NotFoundPage';

type RequirePermissionProps = {
  /** What the user needs to see the page (E44: without it the page does not exist). */
  permission: Permission;
  /** The page; without it the nested routes render. */
  children?: ReactNode;
  /** Shown without the permission; defaults to the 404 page. */
  fallback?: ReactElement;
};

/**
 * Route guard: renders the page when the role allows it, otherwise `NotFoundPage` (or `fallback`).
 * @example <Route element={<RequirePermission permission="documents.access" />}>…</Route>
 */
export function RequirePermission({
  permission,
  children,
  fallback = <NotFoundPage />,
}: RequirePermissionProps): ReactNode {
  const { can } = useSession();
  if (!can(permission)) return fallback;
  return children ?? <Outlet />;
}
