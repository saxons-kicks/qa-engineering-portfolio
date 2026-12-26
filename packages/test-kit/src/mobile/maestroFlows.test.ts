import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { lintMaestroDirectory, lintMaestroFlow } from './maestroFlows';

const MAESTRO_DIR = path.resolve(process.cwd(), 'cases/03-hortifruti-mobile/maestro');

describe('Maestro flow linter', () => {
  it('accepts a well-formed flow', () => {
    const source = [
      'appId: br.com.whiteops.hortifruticaixa',
      'name: smoke',
      'tags:',
      '  - core',
      '---',
      '- launchApp',
      '- assertVisible: "Caixa"',
      '- tapOn: "Caixa"',
    ].join('\n');

    expect(lintMaestroFlow(source)).toEqual([]);
  });

  it('rejects a flow without assertions', () => {
    const source = ['appId: br.com.whiteops.hortifruticaixa', '---', '- launchApp'].join('\n');
    const issues = lintMaestroFlow(source);

    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toMatch(/no assertVisible/);
  });

  it('rejects unknown commands, coordinate taps and long waits', () => {
    const source = [
      'appId: br.com.whiteops.hortifruticaixa',
      '---',
      '- launchApp',
      '- sleep: 5000',
      '- tapOn:',
      '    point: "50%,50%"',
      '- extendedWaitUntil:',
      '    visible: "Caixa"',
      '    timeout: 120000',
      '- assertVisible: "Caixa"',
    ].join('\n');

    const messages = lintMaestroFlow(source).map((issue) => issue.message);

    expect(messages.some((message) => /unknown Maestro command "sleep"/.test(message))).toBe(true);
    expect(messages.some((message) => /tapOn\(point\)/.test(message))).toBe(true);
    expect(messages.some((message) => /120000ms is too long/.test(message))).toBe(true);
  });

  it('rejects invalid YAML with a single actionable message', () => {
    const issues = lintMaestroFlow('appId: [unclosed', 'broken.yaml');

    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toMatch(/invalid YAML/);
  });
});

describe('Case 03 flows on disk', () => {
  const { files, issues } = lintMaestroDirectory(path.join(MAESTRO_DIR, 'flows'));
  const subflows = lintMaestroDirectory(path.join(MAESTRO_DIR, 'subflows'));

  it('ships at least six flows', () => {
    expect(files.length).toBeGreaterThanOrEqual(6);
  });

  it('all flows and subflows pass the lint gate', () => {
    expect(issues).toEqual([]);
    expect(subflows.files.length).toBeGreaterThan(0);
    expect(subflows.issues).toEqual([]);
  });
});
