import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import type { AxeResults, Result } from 'axe-core';

export interface A11yScanOptions {
  include?: string | string[];
  exclude?: string | string[];
  tags?: string[];
}

const DEFAULT_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

function toArray(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export function formatViolations(violations: Result[]): string {
  if (violations.length === 0) return 'No critical/serious accessibility violations.';

  return violations
    .map((violation) => {
      const nodes = violation.nodes
        .map(
          (node) =>
            `    - ${node.target.join(' ')}\n      ${node.html}\n      ${node.failureSummary ?? ''}`,
        )
        .join('\n');
      return `  ${violation.id} [${violation.impact}] ${violation.help}\n${nodes}`;
    })
    .join('\n\n');
}

export class A11yScanner {
  async scan(page: Page, options: A11yScanOptions = {}): Promise<AxeResults> {
    let builder = new AxeBuilder({ page }).withTags(options.tags ?? DEFAULT_TAGS);

    for (const selector of toArray(options.include)) {
      builder = builder.include(selector);
    }

    for (const selector of toArray(options.exclude)) {
      builder = builder.exclude(selector);
    }

    return builder.analyze();
  }

  seriousViolations(results: AxeResults): Result[] {
    return results.violations.filter(
      (violation) => violation.impact === 'critical' || violation.impact === 'serious',
    );
  }

  async expectNoSerious(page: Page, options: A11yScanOptions = {}): Promise<AxeResults> {
    const results = await this.scan(page, options);
    const violations = this.seriousViolations(results);

    expect(violations, formatViolations(violations)).toEqual([]);

    return results;
  }
}
