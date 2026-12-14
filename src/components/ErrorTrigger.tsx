import { useState } from 'react';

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
