/**
 * Messaging channel configuration for CodeForge
 *
 * Defines supported channels, required credentials, and config builders.
 */

export interface ChannelField {
  id: string;
  label: string;
  type: 'text' | 'password' | 'number';
  required: boolean;
  placeholder?: string;
  help?: string;
}

export interface ChannelDef {
  name: string;
  displayName: string;
  description: string;
  fields: ChannelField[];
  plugin?: string;
}

export const CHANNELS: ChannelDef[] = [
  {
    name: 'telegram',
    displayName: 'Telegram',
    description: 'Connect via Telegram Bot API',
    fields: [
      {
        id: 'token',
        label: 'Bot Token',
        type: 'password',
        required: true,
        placeholder: '123456789:ABCdefGHIjklMNOpqrSTUvwxyz',
        help: 'Get from @BotFather'
      }
    ]
  },
  {
    name: 'discord',
    displayName: 'Discord',
    description: 'Connect via Discord Bot API',
    fields: [
      {
        id: 'token',
        label: 'Bot Token',
        type: 'password',
        required: true,
        placeholder: 'YOUR_DISCORD_BOT_TOKEN',
        help: 'From Discord Developer Portal'
      }
    ]
  },
  {
    name: 'slack',
    displayName: 'Slack',
    description: 'Connect via Slack Bot Token',
    fields: [
      {
        id: 'token',
        label: 'Bot Token',
        type: 'password',
        required: true,
        placeholder: 'xoxb-your-token',
        help: 'From Slack API apps page'
      },
      {
        id: 'appToken',
        label: 'App Token (optional)',
        type: 'password',
        required: false,
        placeholder: 'xapp-your-token',
        help: 'For Socket Mode'
      }
    ]
  },
  {
    name: 'web',
    displayName: 'Web UI',
    description: 'Built-in web chat interface',
    fields: []
  }
];

export function buildChannelConfig(name: string, fields: Record<string, string>) {
  const def = CHANNELS.find((c) => c.name === name);
  if (!def) throw new Error(`Unknown channel: ${name}`);

  const config: Record<string, unknown> = { enabled: true };
  for (const field of def.fields) {
    if (field.required && !fields[field.id]) {
      throw new Error(`Missing required field: ${field.id}`);
    }
    if (fields[field.id]) {
      config[field.id] = fields[field.id];
    }
  }
  return config;
}
