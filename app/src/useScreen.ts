import { useCallback, useEffect, useState } from "react";
import { type Command, type Commands, problem, send } from "./backend";

/** Commands that give back the same screen as `C`. */
type Same<C extends Command> = { [K in Command]: Commands[K][1] extends Commands[C][1] ? K : never }[Command];

export type Run<C extends Command> = <K extends Same<C>>(
  command: K,
  args: Commands[K][0],
) => Promise<Commands[C][1] | undefined>;

/** Loads one screen. Every change returns the fresh screen, so nothing gets out of step. */
export function useScreen<C extends "today" | "learning" | "body" | "me">(load: C) {
  const [data, setData] = useState<Commands[C][1]>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run: Run<C> = useCallback(async (command, args) => {
    setBusy(true);
    try {
      const next = (await send(command, args)) as Commands[C][1];
      setData(next);
      setError("");
      return next;
    } catch (e) {
      setError(problem(e));
    } finally {
      setBusy(false);
    }
  }, []);

  const reload = useCallback(() => run(load as unknown as Same<C>, {} as never), [run, load]);
  useEffect(() => void reload(), [reload]);

  return { data, error, busy, run, reload };
}
