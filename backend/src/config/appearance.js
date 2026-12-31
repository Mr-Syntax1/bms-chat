export const GRADIENT_PRESET_IDS = [
  'midnight-aurora',
  'deep-ocean',
  'violet-dusk',
  'forest-night',
  'ember-glow',
  'rose-quartz',
  'slate-fog',
  'northern-lights',
  'warm-cocoa',
  'arctic-mist',
  'discord-blurple',
  'discord-nitro',
  'discord-oled',
  'discord-cobalt',
  'discord-aurora',
];

export const PATTERN_PRESET_IDS = [
  'cats',
  'weather',
  'stars',
  'leaves',
  'coffee',
  'gaming',
  'music',
  'space',
  'geometry',
  'everyday',
  'halloween',
];

export const DEFAULT_APPEARANCE = {
  backgroundGradient: 'midnight-aurora',
  backgroundPattern: 'stars',
};

export function isValidGradientId(value) {
  return typeof value === 'string' && GRADIENT_PRESET_IDS.includes(value);
}

export function isValidPatternId(value) {
  return typeof value === 'string' && PATTERN_PRESET_IDS.includes(value);
}
