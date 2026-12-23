import { getVersion } from "@tauri-apps/api/app";

const LATEST = "https://api.github.com/repos/Tanveer-rajpurohit/godzilla/releases/latest";

/** Compares versions like 0.2.0 and 0.10.1 number by number. */
export function isNewer(theirs: string, ours: string): boolean {
  const parts = (v: string) => v.replace(/^v/, "").split(".").map(Number);
  const [a, b] = [parts(theirs), parts(ours)];
  if ([...a, ...b].some(Number.isNaN)) return false;
  for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  return false;
}

/** The newer version, if there is one. Without internet there simply is none. */
export async function findUpdate(): Promise<string | undefined> {
  try {
    const [reply, ours] = await Promise.all([fetch(LATEST), getVersion()]);
    const { tag_name: tag } = (await reply.json()) as { tag_name?: string };
    return tag && isNewer(tag, ours) ? tag.replace(/^v/, "") : undefined;
  } catch {
    return undefined;
  }
}
