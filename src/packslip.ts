import { join } from 'node:path';
import type { Shell } from './shared.ts';

/** The statement `mise` leaves beside every packslip install ([spec](https://packslip.dev)). */
const STATEMENT_FILE = '.mise-packslip.json';

interface Resource {
  kind?: string;
  shell?: string;
  bin?: string;
}

/**
 * Whether mise loads `command`'s `shell` completion itself, judged from the install's packslip
 * statement: a vendor completion for that shell, or a CLI spec mise derives one from. A resource
 * without a `bin` belongs to the tool's own command, so it only counts when `primary` (not for
 * `providedBy` executables). A missing or unreadable statement means "no", so the caller keeps
 * generating its own completion.
 */
export const hasPackslipCompletion = async (
  installPath: string,
  command: string,
  shell: Shell,
  primary: boolean,
): Promise<boolean> => {
  if (!installPath) {
    return false;
  }
  let resources: unknown;
  try {
    resources = JSON.parse(await Deno.readTextFile(join(installPath, STATEMENT_FILE)))
      ?.predicate?.resources;
  } catch {
    return false;
  }
  if (!Array.isArray(resources)) {
    return false;
  }
  return resources.some(({ kind, shell: forShell, bin }: Resource) =>
    (bin ? bin === command : primary) &&
    (kind === 'cli-spec' || (kind === 'completion' && forShell === shell))
  );
};
