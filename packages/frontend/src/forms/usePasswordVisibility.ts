import { useState } from 'react';

/** Whether a password field shows its text; off by default. */
export function usePasswordVisibility(): { visible: boolean; setVisible: (v: boolean) => void } {
  const [visible, setVisible] = useState(false);
  return { visible, setVisible };
}
