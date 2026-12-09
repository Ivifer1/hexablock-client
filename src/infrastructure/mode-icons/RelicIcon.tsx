import { SvgIcon } from './SvgIcon';
import type { ModeIconProps } from './types';

const HEXA_RELIC_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
  <polygon points="12,2 20.5,7 20.5,17 12,22 3.5,17 3.5,7" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
  <polygon points="12,6.5 16.5,12 12,17.5 7.5,12" fill="currentColor" fill-opacity="0.25" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
</svg>`;

export function RelicIcon(props: ModeIconProps) {
  return <SvgIcon {...props} xml={HEXA_RELIC_SVG} />;
}
