import type { Me } from '@dreck/shared/api/me';
import { createContext } from 'react';
import type { QueryState } from '@/api/useQuery';

export const SessionContext = createContext<QueryState<Me> | null>(null);
