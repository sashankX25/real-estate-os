import { appEnv } from './env';

export interface SiteMeta {
  readonly name: string;
  readonly tagline: string;
  readonly version: string;
  readonly phase: string;
  readonly phaseLabel: string;
  readonly modeLabel: string;
}

export const siteMeta: SiteMeta = {
  name: appEnv.appName,
  tagline: 'Reusable platform foundation for residential & plotted developments.',
  version: '0.3.0',
  phase: 'Phase 3',
  phaseLabel: 'Interactive Masterplan',
  modeLabel: appEnv.dataSource === 'demo' ? 'Local Demo Mode' : 'Configured',
};
