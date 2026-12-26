import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseAllDocuments } from 'yaml';

export interface MaestroIssue {
  file: string;
  message: string;
}

/** Keys that configure a flow instead of executing a command. */
const FLOW_HEADER_KEYS = new Set([
  'appId',
  'name',
  'tags',
  'env',
  'onFlowStart',
  'onFlowComplete',
  'config',
]);

/** Commands accepted by Maestro 2.x. Unknown keys are usually typos. */
const MAESTRO_COMMANDS = new Set([
  'addMedia',
  'assertCondition',
  'assertNotVisible',
  'assertTrue',
  'assertVisible',
  'back',
  'clearState',
  'clearText',
  'copyTextFrom',
  'eraseText',
  'evalScript',
  'extendedWaitUntil',
  'hideKeyboard',
  'inputText',
  'killApp',
  'launchApp',
  'openLink',
  'pasteText',
  'pressKey',
  'repeat',
  'runFlow',
  'runScript',
  'scroll',
  'scrollUntilVisible',
  'setLocation',
  'setOrientation',
  'startRecording',
  'stopApp',
  'stopRecording',
  'swipe',
  'takeScreenshot',
  'tapOn',
  'travel',
  'waitForAnimationToEnd',
]);

export interface LintOptions {
  /** Maximum accepted timeout for extendedWaitUntil / waitForAnimationToEnd. */
  maxTimeoutMs?: number;
}

/**
 * Lints one Maestro flow source. Returns every issue found instead of
 * throwing, so a CI job can report all of them at once.
 */
export function lintMaestroFlow(
  source: string,
  file = '<flow>',
  options: LintOptions = {},
): MaestroIssue[] {
  const issues: MaestroIssue[] = [];
  const maxTimeout = options.maxTimeoutMs ?? 45_000;

  let documents: unknown[];
  try {
    documents = parseAllDocuments(source).map((document) => {
      if (document.errors.length > 0) throw document.errors[0];
      return document.toJS();
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message.split('\n')[0] : String(error);
    return [{ file, message: `invalid YAML: ${detail}` }];
  }

  // Maestro splits the flow header (mapping) from the command list (sequence)
  // with `---`. Both shapes are valid input.
  const header = documents.find(isRecord) ?? {};
  const flow = header as Record<string, unknown>;

  const commands: Array<[string, unknown]> = [];
  for (const document of documents) {
    if (Array.isArray(document)) {
      for (const item of document) {
        if (isRecord(item)) commands.push(...Object.entries(item));
      }
    } else if (isRecord(document)) {
      for (const [key, value] of Object.entries(document)) {
        if (!FLOW_HEADER_KEYS.has(key)) commands.push([key, value]);
      }
    }
  }

  if (typeof flow.appId !== 'string' || !/^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/.test(flow.appId)) {
    issues.push({ file, message: 'missing or malformed appId (expected a reverse-domain id)' });
  }

  if (flow.tags !== undefined && !Array.isArray(flow.tags)) {
    issues.push({ file, message: 'tags must be a list' });
  }

  let assertions = 0;
  let pointTaps = 0;
  let animationWaits = 0;

  for (const [key, value] of commands) {
    if (!MAESTRO_COMMANDS.has(key)) {
      issues.push({ file, message: `unknown Maestro command "${key}"` });
      continue;
    }

    if (key === 'assertVisible' || key === 'assertNotVisible') assertions += 1;

    if (key === 'tapOn' && isRecord(value) && value.point !== undefined) {
      pointTaps += 1;
    }

    if (key === 'waitForAnimationToEnd') {
      animationWaits += 1;
      const timeout = isRecord(value) ? value.timeout : undefined;
      if (typeof timeout === 'number' && timeout > maxTimeout) {
        issues.push({ file, message: `waitForAnimationToEnd timeout ${timeout}ms is too long` });
      }
    }

    if (key === 'extendedWaitUntil' && isRecord(value)) {
      const timeout = value.timeout;
      if (typeof timeout !== 'number' || timeout <= 0) {
        issues.push({ file, message: 'extendedWaitUntil needs a positive timeout' });
      } else if (timeout > maxTimeout) {
        issues.push({ file, message: `extendedWaitUntil timeout ${timeout}ms is too long` });
      }
    }

    if (key === 'runFlow' && typeof value === 'string' && !value.endsWith('.yaml')) {
      issues.push({ file, message: `runFlow target "${value}" should end with .yaml` });
    }
  }

  if (assertions === 0) {
    issues.push({ file, message: 'flow has no assertVisible/assertNotVisible: nothing is proven' });
  }

  if (pointTaps > 0) {
    issues.push({
      file,
      message: `${pointTaps} tapOn(point) found: bind to text or id so it survives layout changes`,
    });
  }

  if (animationWaits > 1) {
    issues.push({ file, message: 'more than one waitForAnimationToEnd: use extendedWaitUntil' });
  }

  return issues;
}

export interface LintDirectoryResult {
  files: string[];
  issues: MaestroIssue[];
}

export function lintMaestroDirectory(directory: string, options: LintOptions = {}): LintDirectoryResult {
  const files = readdirSync(directory)
    .filter((entry) => entry.endsWith('.yaml') || entry.endsWith('.yml'))
    .sort();

  const issues = files.flatMap((entry) => {
    const fullPath = path.join(directory, entry);
    return lintMaestroFlow(readFileSync(fullPath, 'utf8'), entry, options);
  });

  return { files, issues };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
