export type SettingType = 'string' | 'number' | 'boolean';

export interface SettingDefinition {
  key: string;
  type: SettingType;
  group: string;
  description: string;
}

export interface StoreSettingsResponse {
  grouped: Record<string, Record<string, string | number | boolean>>;
  values: Record<string, string | number | boolean>;
  definitions: SettingDefinition[];
  aliases: Record<string, string>;
}

export type UpdateSettingsPayload = Record<string, string | number | boolean>;
