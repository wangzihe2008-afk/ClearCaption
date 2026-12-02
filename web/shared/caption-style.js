export const DEFAULT_CAPTION_COLOR = '#ffffff';
export const DEFAULT_TRANSLATION_COLOR = '#e9d8ff';
export const CAPTION_SHADOW = '0 1px 3px #000,0 1px 6px #000,0 2px 12px #000b';
export const isCaptionColor = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
export function normalizeCaptionStyle(value = {}) {
  return {
    color: isCaptionColor(value?.color) ? value.color.toLowerCase() : null,
    highlight: isCaptionColor(value?.highlight) ? value.highlight.toLowerCase() : 'transparent',
  };
}
export function readCaptionStyle(storage) {
  try { return normalizeCaptionStyle(JSON.parse(storage.getItem('cc-caption-style'))); }
  catch { return normalizeCaptionStyle(); }
}
export function readRecentColors(storage) {
  try {
    const values = JSON.parse(storage.getItem('cc-recent-colors'));
    return Array.isArray(values) ? [...new Set(values.filter(isCaptionColor).map(color => color.toLowerCase()))].slice(0,6) : [];
  } catch { return []; }
}
export function rememberColor(storage, color) {
  const recent = readRecentColors(storage);
  if (!isCaptionColor(color)) return recent;
  const next = [color.toLowerCase(), ...recent.filter(value => value !== color.toLowerCase())].slice(0,6);
  storage.setItem('cc-recent-colors', JSON.stringify(next));
  return next;
}
export function applyCaptionStyle(root, data) {
  const style = normalizeCaptionStyle(data);
  const size = Math.max(14, Math.min(54, Number(data?.size) || 32));
  root.style.setProperty('--floating-size', `${size}px`);
  root.style.setProperty('--floating-color', style.color || DEFAULT_CAPTION_COLOR);
  root.style.setProperty('--floating-translation-color', style.color || DEFAULT_TRANSLATION_COLOR);
  root.style.setProperty('--floating-highlight', style.highlight);
  root.style.setProperty('--floating-shadow', style.highlight === 'transparent' ? CAPTION_SHADOW : 'none');
}

export function hsvToHex(hue, saturation, value) {
  const channel = offset => {
    const k = (offset + hue / 60) % 6;
    return Math.round(255 * value * (1 - saturation * Math.max(0, Math.min(k,4-k,1)))).toString(16).padStart(2,'0');
  };
  return `#${channel(5)}${channel(3)}${channel(1)}`;
}
export function hexToHsv(hex) {
  const [r,g,b] = [1,3,5].map(offset => parseInt(hex.slice(offset,offset+2),16) / 255);
  const max=Math.max(r,g,b), min=Math.min(r,g,b), delta=max-min;
  let hue=0;
  if(delta) hue=60*(max===r ? ((g-b)/delta+6)%6 : max===g ? (b-r)/delta+2 : (r-g)/delta+4);
  return { h:hue, s:max ? delta/max : 0, v:max };
}
