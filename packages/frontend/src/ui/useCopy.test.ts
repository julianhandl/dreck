import { describe, expect, test } from 'bun:test';
import { copyToClipboard } from './useCopy';

describe('copyToClipboard', () => {
  test('copies the text and reports copied', async () => {
    const written: string[] = [];
    const clipboard = { writeText: async (text: string): Promise<void> => void written.push(text) };
    expect(await copyToClipboard('docker logs dreck', clipboard)).toBe('copied');
    expect(written).toEqual(['docker logs dreck']);
  });

  test('T-H-14 clipboard error gives the failed state (fallback text)', async () => {
    const clipboard = {
      writeText: async (): Promise<void> => {
        throw new Error('NotAllowedError');
      },
    };
    expect(await copyToClipboard('x', clipboard)).toBe('failed');
  });

  test('T-H-14 missing clipboard API (plain HTTP) gives the failed state', async () => {
    expect(await copyToClipboard('x', undefined)).toBe('failed');
  });
});
