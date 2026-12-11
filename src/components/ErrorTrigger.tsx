import { useState } from 'react';

/**
 * Demo control for the Error Boundary. A boundary only catches errors thrown while rendering, not
 * inside event handlers — so the click just sets state, and the next render throws.
 */
export function ErrorTrigger() {
  const [shouldThrow, setShouldThrow] = useState(false);

  if (shouldThrow) {
    throw new Error('Test error: thrown on purpose by the "Trigger test error" button.');
  }

  return (
    <button type="button" className="button button--danger" onClick={() => setShouldThrow(true)}>
      Trigger test error
    </button>
  );
}
