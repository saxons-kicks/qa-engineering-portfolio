# ADR 0004 — k6 for performance cases, JMeter as a comparison

- **Status:** Proposed (Case 04)
- **Date:** 2026-12-19

## Context

Case 04 will cover load and reliability. Job postings still mention JMeter more
often than k6, but code-first tools fit this portfolio's CI-centric approach
better. The point is to demonstrate load modeling and SLO thinking, not GUI
scripting.

## Decision

Use **k6** as the primary tool:

- scenarios and thresholds live in version control as JavaScript;
- CI exit codes are driven by explicit SLO thresholds (p95, error rate);
- results export to JSON/HTML for trend reporting.

Run one equivalent JMeter scenario and document the trade-offs, so the portfolio
shows familiarity with the enterprise standard without maintaining two full
suites.

## Consequences

**Positive**

- Performance gates are code-reviewed like any other test.
- Low resource usage in CI containers.
- Metrics and thresholds are explicit and reproducible.

**Negative**

- Smaller installed base than JMeter; some teams will expect JMeter artifacts.
- Scripting load profiles requires more discipline than recording a GUI test.

## Alternatives considered

- **JMeter only:** strong market recognition, weaker fit for code review and CI
  ergonomics.
- **Gatling:** good fit, but Scala adds a learning surface unrelated to QA
  fundamentals.
- **Locust:** viable, but Python tooling is less aligned with the rest of the
  portfolio.
