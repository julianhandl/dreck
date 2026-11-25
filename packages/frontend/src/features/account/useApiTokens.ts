import type { ApiToken } from '@dreck/shared/api/me';
import { useReducer, useState } from 'react';
import { api } from '@/api/api-client';
import { type QueryState, useQuery } from '@/api/useQuery';
import { type Submit, useSubmit } from '@/forms/useSubmit';
import { useI18n } from '@/i18n/useI18n';

const DAY_MS = 86_400_000;

/** "nie", "heute" or "vor n Tagen" for the last use of a token. */
export function lastUsedLabel(
  lastUsedAt: string | null,
  now: number,
  t: { never: string; today: string; daysAgo: (n: number) => string },
): string {
  if (lastUsedAt === null) return t.never;
  const days = Math.floor((now - Date.parse(lastUsedAt)) / DAY_MS);
  return days <= 0 ? t.today : t.daysAgo(days);
}

export type TokenState = {
  /** The secret of the token just created; shown once, gone with the next action. */
  secret: { name: string; value: string } | null;
  /** Token the user is about to revoke (confirmation open). */
  revoking: ApiToken | null;
  /** Revoked ids; their rows vanish before the list loads again. */
  hidden: number[];
};

export type TokenAction =
  | { type: 'created'; name: string; secret: string }
  | { type: 'askRevoke'; token: ApiToken }
  | { type: 'cancelRevoke' }
  | { type: 'revoked'; id: number }
  | { type: 'dismissSecret' };

export const INITIAL_TOKEN_STATE: TokenState = { secret: null, revoking: null, hidden: [] };

export function tokenReducer(state: TokenState, action: TokenAction): TokenState {
  switch (action.type) {
    case 'created':
      return { ...state, secret: { name: action.name, value: action.secret } };
    case 'askRevoke':
      return { ...state, revoking: action.token };
    case 'cancelRevoke':
      return { ...state, revoking: null };
    case 'revoked':
      return { ...state, revoking: null, hidden: [...state.hidden, action.id] };
    case 'dismissSecret':
      return { ...state, secret: null };
  }
}

/** The tokens without the revoked ones. */
export function visibleTokens(tokens: ApiToken[], hidden: number[]): ApiToken[] {
  return tokens.filter((token) => !hidden.includes(token.id));
}

export type ApiTokens = {
  query: QueryState<ApiToken[]>;
  state: TokenState;
  /** Name field of "Neuer Token". */
  name: string;
  now: number;
  create: Submit<null>;
  revoke: Submit<null>;
  handleNameChange: (value: string) => void;
  handleAskRevoke: (token: ApiToken) => void;
  handleRevokeOpenChange: (open: boolean) => void;
  handleDismissSecret: () => void;
};

/** Token list, creation with a one-time secret and revocation with confirmation. */
export function useApiTokens(): ApiTokens {
  const { messages } = useI18n();
  const query = useQuery<ApiToken[]>('/me/tokens');
  const [state, dispatch] = useReducer(tokenReducer, INITIAL_TOKEN_STATE);
  const [name, setName] = useState('');

  const create = useSubmit(
    async () => {
      const created = await api.post<{ token: ApiToken; secret: string }>('/me/tokens', {
        name: name.trim(),
      });
      dispatch({ type: 'created', name: created.token.name, secret: created.secret });
      setName('');
    },
    {
      validate: (): Record<string, string> =>
        name.trim() ? {} : { name: messages.errors.validation_failed },
    },
  );

  const revoke = useSubmit(async () => {
    if (!state.revoking) return;
    await api.delete(`/me/tokens/${state.revoking.id}`);
    dispatch({ type: 'revoked', id: state.revoking.id });
  });

  return {
    query,
    state,
    name,
    now: Date.now(),
    create,
    revoke,
    handleNameChange: setName,
    handleAskRevoke: (token) => dispatch({ type: 'askRevoke', token }),
    handleRevokeOpenChange: (open) => {
      if (!open) dispatch({ type: 'cancelRevoke' });
    },
    handleDismissSecret: () => dispatch({ type: 'dismissSecret' }),
  };
}
