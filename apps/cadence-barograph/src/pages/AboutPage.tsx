import { Callout, PageHeader, Section } from '@x10/shared/ui';

import {
  ACUTE_DAYS,
  ACWR_DANGER,
  ACWR_SWEET_MAX,
  ACWR_SWEET_MIN,
  CHRONIC_DAYS,
  CUTBACK_EVERY_WEEKS,
  CUTBACK_FACTOR,
  FORM_MAX_PCT,
  FORM_MIN_PCT,
  MAX_WEEKLY_RAMP_PCT,
  MIN_DAYS_FOR_RATIO,
  NIGGLE_CAP_DAYS,
  NIGGLE_CAP_FACTOR,
  NIGGLE_CAP_SEVERITY,
  TAPER,
} from '../domain/config';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <PageHeader title="About Cadence Barograph" />

      <Section title="What it solves">
        <p className="text-sm leading-relaxed text-fg">
          Runners preparing for a goal race either ramp too quickly and pick up a niggle, or build too slowly and arrive
          undertrained. Cadence Barograph turns every session into session-RPE load, traces chronic fitness (CTL) against
          acute fatigue (ATL) on a brass recording barograph, and clamps weekly ramps and race tapers inside safe rules.
        </p>
      </Section>

      <Section title="Rules & thresholds">
        <ul className="list-disc space-y-2 pl-5 text-sm text-fg">
          <li>
            <strong>Session load:</strong> <code>minutes × rpe</code> (arbitrary units). Rest days count as zero.
          </li>
          <li>
            <strong>EWMA Acute & Chronic:</strong> <code>λ = 2 / (N + 1)</code> with N = {ACUTE_DAYS} (acute) and N ={' '}
            {CHRONIC_DAYS} (chronic). Sweet spot ACWR {ACWR_SWEET_MIN}–{ACWR_SWEET_MAX}, caution above {ACWR_SWEET_MAX},
            danger above {ACWR_DANGER}. No ratio is shown until {MIN_DAYS_FOR_RATIO} days of data exist (&ldquo;building base&rdquo;).
          </li>
          <li>
            <strong>Form:</strong> <code>chronic − acute</code>; race-day target is +{FORM_MIN_PCT}% to +{FORM_MAX_PCT}% of chronic.
          </li>
          <li>
            <strong>Ramp & Taper:</strong> weekly distance rises at most {MAX_WEEKLY_RAMP_PCT}% with a{' '}
            {CUTBACK_FACTOR * 100}% cut-back every {CUTBACK_EVERY_WEEKS}th week. Final 14 days taper at{' '}
            {TAPER[0] * 100}% then {TAPER[1] * 100}% of peak volume. Severity {NIGGLE_CAP_SEVERITY}+ niggles cap the next{' '}
            {NIGGLE_CAP_DAYS} days at {NIGGLE_CAP_FACTOR * 100}% of allowed load.
          </li>
        </ul>
      </Section>

      <Callout tone="neutral" title="Scope note">
        Cadence Barograph supports running-club training load planning; it is not medical, physiotherapy, or clinical advice.
      </Callout>
    </div>
  );
}
