import { useState } from 'react';

// For a name that is added on its own page: it is the one in the list that was not there before
export function useAdded(ids: string[]) {
  const [before, setBefore] = useState<string[]>();
  return { added: before && ids.find((id) => !before.includes(id)), watch: () => setBefore(ids), stop: () => setBefore(undefined) };
}
