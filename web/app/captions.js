export function needsTranslation(session, target) {
  return target !== 'off' && (session.language === 'auto' || target !== session.language);
}

export function captionText(session, target, partial = '') {
  const last = session.entries.at(-1);
  if (session.language === 'auto') return { text: last?.translations?.[target] || '', translation: '', pending: !!last && !last.translations?.[target] && !last.translationErrors?.[target], failed: !!last?.translationErrors?.[target] };
  return { text: partial || last?.text || '', translation: !partial && needsTranslation(session, target) ? last?.translations?.[target] || '' : '', pending: false };
}

export function transcriptText(session, entry, target) {
  return session.language === 'auto' ? entry.translations?.[target] || '' : entry.text;
}
