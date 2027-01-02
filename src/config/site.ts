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
  tagline: 'Curated real estate development and mandate advisory.',
  version: '1.0.0',
  phase: 'Meraki',
  phaseLabel: 'Real Estate Development & Mandate',
  modeLabel: 'Meraki Prop Solutions',
};
