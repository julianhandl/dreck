import { Form } from '@base-ui/react/form';
import { LANGUAGES } from '@dreck/shared/i18n';
import type { ReactElement } from 'react';
import { useSession } from '@/features/session/useSession';
import { FormStatus } from '@/forms/FormStatus';
import { PasswordField } from '@/forms/PasswordField';
import { TextField } from '@/forms/TextField';
import { useI18n } from '@/i18n/useI18n';
import { useSettings } from '@/settings/useSettings';
import { Button } from '@/ui/Button';
import { CopyButton } from '@/ui/CopyButton';
import { Modal } from '@/ui/Modal';
import { Page, PageTitle } from '@/ui/Page';
import { QueryView } from '@/ui/QueryView';
import { Select } from '@/ui/Select';
import { lastUsedLabel, useApiTokens, visibleTokens } from './useApiTokens';
import { useLogout } from './useLogout';
import { usePasswordForm } from './usePasswordForm';
import { type LanguageChoice, useProfileForm } from './useProfileForm';

const SAVED = 'font-medium text-temp-success empty:sr-only';
const SECTION = 'grid gap-x-8 gap-y-4 border-temp-divider border-t pt-6 sm:grid-cols-[12rem_1fr]';

/**
 * Account page: profile (name, email, language), password, API tokens and logout.
 * @example <Route path="account" element={<AccountPage />} />
 */
export function AccountPage(): ReactElement {
  const { messages } = useI18n();
  const { me } = useSession();
  const settings = useSettings();
  const profile = useProfileForm();
  const password = usePasswordForm();
  const tokens = useApiTokens();
  const logout = useLogout();
  const t = messages.account;
  const { submit } = profile;
  const dateFormat = new Intl.DateTimeFormat(settings.language, { dateStyle: 'medium' });

  const languageOptions: { value: LanguageChoice; label: string }[] = [
    {
      value: 'instance',
      label: t.languageInstance(messages.settings.languages[settings.language]),
    },
    ...LANGUAGES.map((l) => ({ value: l, label: messages.settings.languages[l] })),
  ];

  return (
    <Page>
      <PageTitle>{t.title}</PageTitle>

      <section aria-labelledby="account-profile" className={SECTION}>
        <h2 id="account-profile" className="font-medium text-xl">
          {t.profile}
        </h2>
        <Form
          ref={submit.formRef}
          errors={submit.errors}
          onFormSubmit={(values) => submit.handleSubmit(values)}
          className="flex flex-col gap-4"
        >
          <TextField
            name="name"
            label={t.name}
            required
            autoComplete="name"
            value={profile.draft.name}
            onValueChange={profile.handleNameChange}
            inputClassName="max-w-md"
          />
          <TextField
            name="email"
            label={t.email}
            type="email"
            required
            autoComplete="email"
            value={profile.draft.email}
            onValueChange={profile.handleEmailChange}
            inputClassName="max-w-md"
          />
          {profile.needsPassword && (
            <PasswordField
              name="currentPassword"
              label={t.currentPassword}
              autoComplete="current-password"
            />
          )}
          <Select
            name="language"
            label={t.language}
            value={profile.draft.language}
            options={languageOptions}
            onValueChange={profile.handleLanguageChange}
          />
          <p className="text-sm text-temp-ink-muted">{t.role(messages.team.roles[me.role])}</p>
          <FormStatus submit={submit} />
          <p role="status" className={SAVED}>
            {profile.saved ? messages.settings.saved : ''}
          </p>
          <div>
            <Button variant="primary" type="submit" aria-disabled={submit.pending}>
              {t.saveProfile}
            </Button>
          </div>
        </Form>
      </section>

      <section aria-labelledby="account-password" className={SECTION}>
        <h2 id="account-password" className="font-medium text-xl">
          {t.password}
        </h2>
        <Form
          ref={password.submit.formRef}
          errors={password.submit.errors}
          onFormSubmit={(values) => password.submit.handleSubmit(values)}
          className="flex max-w-md flex-col gap-4"
        >
          <PasswordField
            name="currentPassword"
            label={t.currentPassword}
            autoComplete="current-password"
          />
          <PasswordField name="newPassword" label={t.newPassword} autoComplete="new-password" />
          <FormStatus submit={password.submit} />
          <p role="status" className={SAVED}>
            {password.saved ? t.passwordSaved : ''}
          </p>
          <div>
            <Button variant="primary" type="submit" aria-disabled={password.submit.pending}>
              {t.savePassword}
            </Button>
          </div>
        </Form>
      </section>

      <section aria-labelledby="account-tokens" className={SECTION}>
        <h2 id="account-tokens" className="font-medium text-xl">
          {t.tokens}
        </h2>
        <div className="flex flex-col gap-4">
          <p>{t.tokensIntro}</p>
          <QueryView state={tokens.query}>
            {(list) => {
              const rows = visibleTokens(list, tokens.state.hidden);
              return rows.length === 0 ? (
                <p className="text-temp-ink-muted">{t.noTokens}</p>
              ) : (
                <table className="w-full text-left">
                  <thead>
                    <tr>
                      <th scope="col" className="py-2 font-medium">
                        {t.tokenName}
                      </th>
                      <th scope="col" className="py-2 font-medium">
                        {t.tokenCreated}
                      </th>
                      <th scope="col" className="py-2 font-medium">
                        {t.tokenLastUsed}
                      </th>
                      <th scope="col">
                        <span className="sr-only">{messages.common.actions}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((token) => (
                      <tr key={token.id} className="border-temp-divider border-t">
                        <th scope="row" className="py-2 font-normal">
                          {token.name}
                        </th>
                        <td>{dateFormat.format(new Date(token.createdAt))}</td>
                        <td>{lastUsedLabel(token.lastUsedAt, tokens.now, t)}</td>
                        <td className="text-right">
                          <Button
                            variant="danger"
                            size="sm"
                            aria-label={`${t.revoke}: ${token.name}`}
                            onClick={() => tokens.handleAskRevoke(token)}
                          >
                            {t.revoke}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              );
            }}
          </QueryView>
          <Form
            ref={tokens.create.formRef}
            errors={tokens.create.errors}
            onFormSubmit={() => tokens.create.handleSubmit(null)}
            className="flex flex-wrap items-end gap-3"
          >
            <TextField
              name="name"
              label={t.tokenName}
              autoComplete="off"
              value={tokens.name}
              onValueChange={tokens.handleNameChange}
              inputClassName="max-w-xs"
            />
            <Button type="submit" aria-disabled={tokens.create.pending}>
              {t.newToken}
            </Button>
          </Form>
          <FormStatus submit={tokens.create} />
          {tokens.state.secret && (
            <div role="status" className="flex flex-wrap items-center gap-3">
              <p className="basis-full font-medium">{tokens.state.secret.name}</p>
              <code className="break-all rounded-temp-control bg-temp-band px-3 py-2">
                {tokens.state.secret.value}
              </code>
              <CopyButton text={tokens.state.secret.value} label={messages.login.logHelp.copy} />
              <p className="basis-full text-sm text-temp-ink-muted">{t.tokenShownOnce}</p>
              <Button size="sm" onClick={tokens.handleDismissSecret}>
                {messages.common.cancel}
              </Button>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="account-logout" className={SECTION}>
        <h2 id="account-logout" className="sr-only">
          {t.logout}
        </h2>
        <div className="sm:col-start-2">
          <Button aria-disabled={logout.pending} onClick={() => logout.handleSubmit(null)}>
            {t.logout}
          </Button>
          <FormStatus submit={logout} />
        </div>
      </section>

      <Modal
        title={t.revoke}
        open={tokens.state.revoking !== null}
        onOpenChange={tokens.handleRevokeOpenChange}
      >
        <div className="flex flex-col gap-4">
          <p>{t.revokeConfirm(tokens.state.revoking?.name ?? '')}</p>
          <FormStatus submit={tokens.revoke} />
          <div className="flex flex-wrap gap-3">
            <Button
              variant="primary"
              aria-disabled={tokens.revoke.pending}
              onClick={() => tokens.revoke.handleSubmit(null)}
            >
              {t.revoke}
            </Button>
            <Button onClick={() => tokens.handleRevokeOpenChange(false)}>
              {messages.common.cancel}
            </Button>
          </div>
        </div>
      </Modal>
    </Page>
  );
}
