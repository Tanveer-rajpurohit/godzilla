const lines = {
  Train: "M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12",
  Eat: "M3 11h18a9 9 0 0 1-18 0zM9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4",
  You: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-4 4-6 8-6s8 2 8 6",
};

export type Tab = keyof typeof lines;

export function TabIcon({ name }: { name: Tab }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path d={lines[name]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="round" />
    </svg>
  );
}
