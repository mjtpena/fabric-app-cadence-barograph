import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Cadence Barograph: brass recording barograph for training load and race taper',
  persona: 'demo-spike',
  scenes: [
    {
      id: 'hook',
      say: [
        'Runners ramp too fast in February and pick up a niggle, or build too slowly and arrive untrained.',
        'Cadence Barograph traces chronic fitness against acute fatigue on a brass recording barograph.',
      ],
      async run(h) {
        await h.goto('/', 'demo-spike');
        await h.pause(1800);
      },
    },
    {
      id: 'danger-band',
      say: [
        'When this week spikes above 1.5 times last month, the brass nib crosses into the crimson danger band.',
        'Switching to the Coach view shows only shared club zones; private session notes never leave the athlete.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('radio', { name: 'Coach' }));
        await h.pause(1800);
      },
    },
    {
      id: 'building-base',
      say: [
        'For a runner with only fifteen days of history, the barograph holds off on a ratio and shows building base.',
      ],
      async run(h) {
        await h.goto('/', 'demo-base');
        await h.pause(1600);
      },
    },
    {
      id: 'niggle-cap',
      say: [
        'When a severity two niggle is logged, the Tide table automatically caps allowed daily load at sixty percent for seven days.',
      ],
      async run(h) {
        await h.goto('/tide-table', 'demo-niggle');
        await h.pause(1800);
      },
    },
    {
      id: 'race-card',
      say: [
        'And with a race date set, the Race card maps the final fourteen-day taper at seventy then fifty percent of peak volume.',
      ],
      async run(h) {
        await h.goto('/race-card', 'demo-coach');
        await h.pause(1800);
      },
    },
  ],
};
