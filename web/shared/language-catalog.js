// Curated subset of Gemini Transcribe Live's documented languages.
// Source: https://aistudio.google.com/docs/live-api/live-transcribe#supported-languages
const rows = [
 ['en','English','English','en-US'],['fr','Français','French','fr-FR'],['zh','简体中文','Simplified Chinese','cmn-Hans-CN'],['es','Español','Spanish','es-US'],['pt','Português','Portuguese','pt-BR'],['hi','हिन्दी','Hindi','hi-IN'],['ar','العربية','Arabic','ar-EG'],
 ['de','Deutsch','German','de-DE'],['it','Italiano','Italian','it-IT'],['nl','Nederlands','Dutch','nl-NL'],['ja','日本語','Japanese','ja-JP'],['ko','한국어','Korean','ko-KR'],['ru','Русский','Russian','ru-RU'],['uk','Українська','Ukrainian','uk-UA'],['pl','Polski','Polish','pl-PL'],['tr','Türkçe','Turkish','tr-TR'],['vi','Tiếng Việt','Vietnamese','vi-VN'],['th','ไทย','Thai','th-TH'],['id','Bahasa Indonesia','Indonesian','id-ID'],['ms','Bahasa Melayu','Malay','ms-MY'],['fil','Filipino','Filipino','fil-PH'],
 ['sv','Svenska','Swedish','sv-SE'],['da','Dansk','Danish','da-DK'],['nb','Norsk','Norwegian','nb-NO'],['fi','Suomi','Finnish','fi-FI'],['el','Ελληνικά','Greek','el-GR'],['cs','Čeština','Czech','cs-CZ'],['ro','Română','Romanian','ro-RO'],['hu','Magyar','Hungarian','hu-HU'],['sk','Slovenčina','Slovak','sk-SK'],['sl','Slovenščina','Slovenian','sl-SI'],['bg','Български','Bulgarian','bg-BG'],['hr','Hrvatski','Croatian','hr-HR'],['sr','Српски','Serbian','sr-RS'],['bs','Bosanski','Bosnian','bs-BA'],['lt','Lietuvių','Lithuanian','lt-LT'],['lv','Latviešu','Latvian','lv-LV'],['et','Eesti','Estonian','et-EE'],
 ['bn','বাংলা','Bengali','bn-BD'],['is','Íslenska','Icelandic','is-IS'],['te','తెలుగు','Telugu','te-IN'],['mr','मराठी','Marathi','mr-IN'],['gu','ગુજરાતી','Gujarati','gu-IN'],['kn','ಕನ್ನಡ','Kannada','kn-IN'],['ml','മലയാളം','Malayalam','ml-IN'],['uz','O‘zbekcha','Uzbek','uz-UZ'],['pa','ਪੰਜਾਬੀ','Punjabi','pa-IN'],['ne','नेपाली','Nepali','ne-NP'],['sw','Kiswahili','Swahili','sw-KE'],['af','Afrikaans','Afrikaans','af-ZA'],['ca','Català','Catalan','ca-ES'],['fa','فارسی','Persian','fa-IR'],['he','עברית','Hebrew','he-IL'],['hy','Հայերեն','Armenian','hy-AM'],['ka','ქართული','Georgian','ka-GE']
];
export const captionCatalog = Object.fromEntries(rows.filter(row => !['bs','hy','ka','af','ca'].includes(row[0])).map(([code,label,name,bcp47])=>[code,{label,name,bcp47}]));
export const captionLanguages = Object.fromEntries(Object.entries(captionCatalog).map(([code,language])=>[code,language.label]));
export const originalLanguages = { en:'English',fr:'Français',zh:'简体中文',es:'Español',pt:'Português',hi:'हिन्दी',ar:'العربية' };

export const languages = captionLanguages;
export const isRtlLocale = value => ['ar','he','fa','ur'].includes(value);
