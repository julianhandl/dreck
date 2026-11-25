import type { ReactElement } from 'react';
import { useI18n } from '@/i18n/useI18n';
import { Button } from '@/ui/Button';
import { CheckIcon } from '@/ui/icons';
import { useCopy } from '@/ui/useCopy';

type CopyButtonProps = {
  /** Text that goes to the clipboard. */
  text: string;
  /** Visible label and accessible name, e.g. "Kopieren". */
  label: string;
};

/**
 * Button that copies `text`; shows "Kopiert" afterwards. Without clipboard access it shows
 * a hint to copy by hand (the text itself must be selectable next to the button).
 * @example <CopyButton text="docker logs dreck" label="Kopieren" />
 */
export function CopyButton({ text, label }: CopyButtonProps): ReactElement {
  const { messages } = useI18n();
  const t = messages.login.logHelp;
  const { state, handleCopy } = useCopy(text);
  return (
    <>
      <Button size="sm" onClick={handleCopy}>
        {state === 'copied' && <CheckIcon />}
        {state === 'copied' ? t.copied : label}
      </Button>
      <p role="status" className="basis-full text-sm text-temp-ink-muted empty:sr-only">
        {state === 'failed' ? t.copyFailed : ''}
      </p>
    </>
  );
}
