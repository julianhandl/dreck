import { messages } from '@dreck/shared/i18n';
import { type ReactElement, type ReactNode, useContext, useEffect, useMemo } from 'react';
import { SessionContext } from '@/features/session/session-context';
import { SettingsContext } from '@/settings/settings-context';
import { browserLanguage } from './browser-language';
import { I18nContext } from './i18n-context';
import { resolveLanguage } from './resolve-language';

type I18nProviderProps = {
  /** The app, which reads the messages via `useI18n`. */
  children: ReactNode;
};

/**
 * Provides `me.language ?? settings.language` and its messages; without a loaded session or
 * settings (public pages, login) the browser language. Keeps `<html lang>` in sync.
 * @example <SessionProvider><SettingsProvider><I18nProvider><App /></I18nProvider></SettingsProvider></SessionProvider>
 */
export function I18nProvider({ children }: I18nProviderProps): ReactElement {
  const session = useContext(SessionContext);
  const settings = useContext(SettingsContext);
  const language = resolveLanguage(
    session?.status === 'ready' ? session.data : null,
    settings?.status === 'ready' ? settings.settings : null,
    browserLanguage(),
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(() => ({ language, messages: messages[language] }), [language]);
  return <I18nContext value={value}>{children}</I18nContext>;
}
