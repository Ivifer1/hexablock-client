import { SvgIcon } from './SvgIcon';
import { HEXA_RELIC_SVG } from './svgSources';
import type { ModeIconProps } from './types';

export function RelicIcon(props: ModeIconProps) {
  return <SvgIcon {...props} xml={HEXA_RELIC_SVG} />;
}
