export const TITLE_LIMIT = 20;
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
export function titleCharacters(value) {
  return segmenter ? Array.from(segmenter.segment(String(value)), part => part.segment) : Array.from(String(value));
}
export const limitTitle = value => titleCharacters(value).slice(0,TITLE_LIMIT).join('');
export const validEditedTitle = value => typeof value === 'string' && value.trim().length > 0 && !/[\u0000-\u001f\u007f]/.test(value) && titleCharacters(value).length <= TITLE_LIMIT;
