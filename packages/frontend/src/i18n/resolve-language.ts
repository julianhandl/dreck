import type { Me } from '@dreck/shared/api/me';
import type { Settings } from '@dreck/shared/api/settings';
import type { Language } from '@dreck/shared/i18n';

/** UI language (E76): the user's own, else the instance's, else (before login) the browser's. */
export function resolveLanguage(
  me: Pick<Me, 'language'> | null,
  settings: Pick<Settings, 'language'> | null,
  browser: Language,
): Language {
  return me?.language ?? settings?.language ?? browser;
}
