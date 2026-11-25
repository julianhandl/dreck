import { useState } from 'react';

/** `failed`: clipboard API missing (plain HTTP outside localhost) or refused. */
export type CopyState = 'idle' | 'copied' | 'failed';

type ClipboardLike = Pick<Clipboard, 'writeText'>;

/** Writes the text to the clipboard; never throws. */
export async function copyToClipboard(
  text: string,
  clipboard: ClipboardLike | undefined = globalThis.navigator?.clipboard,
): Promise<'copied' | 'failed'> {
  try {
    if (!clipboard) return 'failed';
    await clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

/** Copy state and handler for one text, e.g. a command or a link. */
export function useCopy(text: string): { state: CopyState; handleCopy: () => Promise<void> } {
  const [state, setState] = useState<CopyState>('idle');
  async function handleCopy(): Promise<void> {
    setState(await copyToClipboard(text));
  }
  return { state, handleCopy };
}
