import type { SettingsViewDTO } from '../../dtos/settings.dto';

export interface ISettingsOutputPort {
  presentSettings(view: SettingsViewDTO): void;
}
