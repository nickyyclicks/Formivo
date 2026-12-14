import type { Config } from 'tailwindcss';
// The Formivo preset (from DESIGN.md) replaces Tailwind's colours, radii and fonts with the design tokens.
// eslint-disable-next-line @typescript-eslint/no-require-imports
import preset from './tailwind.preset.cjs';

export default {
  presets: [preset as unknown as Partial<Config>],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
} satisfies Config;
