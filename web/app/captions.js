export function needsTranslation(session, target) {
  return target !== 'off' && (session.language === 'auto' || target !== session.language);
}

export function captionText(session, target, partial = '', preview = '') {
  const last = session.entries.at(-1);
  if (session.language === 'auto') return { text: preview || last?.translations?.[target] || '', translation: '', pending: !!last && !last.translations?.[target] && !last.translationErrors?.[target], failed: !!last?.translationErrors?.[target] };
  return { text: partial || last?.text || '', translation: needsTranslation(session, target) ? (partial ? preview : preview || last?.translations?.[target]) || '' : '', pending: false };
}

export function transcriptText(session, entry, target) {
  return session.language === 'auto' ? entry.translations?.[target] || '' : entry.text;
}
