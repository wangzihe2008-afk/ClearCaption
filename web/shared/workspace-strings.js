// Workspace-specific labels override the shared marketing copy.
const rows = {
  dashboard: ['Home', 'Accueil', '首页', 'Inicio', 'Início', 'होम', 'الرئيسية'],
  library: ['Saved Sessions', 'Sessions enregistrées', '已保存的课堂', 'Sesiones guardadas', 'Sessões salvas', 'सहेजे गए सत्र', 'الجلسات المحفوظة'],
  welcome: ['Add captions to your classroom.', 'Ajoutez des sous-titres à votre cours.', '为你的课堂添加字幕。', 'Añade subtítulos a tu clase.', 'Adicione legendas à sua aula.', 'अपनी कक्षा में कैप्शन जोड़ें।', 'أضف ترجمات نصية إلى درسك.'],
  chooseRole: ['How will you join today?', 'Comment participez-vous aujourd’hui ?', '今天，你想如何参与？', '¿Cómo participarás hoy?', 'Como você vai participar hoje?', 'आज आप कैसे जुड़ना चाहेंगे?', 'كيف ستشارك اليوم؟'],
  roleSpeaker: ['Speaker', 'Intervenant', '演讲者', 'Presentador', 'Apresentador', 'वक्ता', 'المتحدث'],
  roleListener: ['Listener', 'Auditeur', '听众', 'Oyente', 'Ouvinte', 'श्रोता', 'المستمع'],
  chooseSpeaker: ["I’m a speaker", 'Je suis intervenant', '我是演讲者', 'Soy presentador', 'Sou apresentador', 'मैं वक्ता हूँ', 'أنا متحدث'],
  chooseListener: ["I’m a listener", 'Je suis auditeur', '我是听众', 'Soy oyente', 'Sou ouvinte', 'मैं श्रोता हूँ', 'أنا مستمع'],
  speakerChoiceText: ['Present your class. Share a code. Bring everyone along.', 'Présentez votre cours et partagez un code avec tous.', '开始演讲，分享课堂码，让每个人都能跟上。', 'Presenta tu clase y comparte un código con todos.', 'Apresente sua aula e compartilhe um código.', 'कक्षा प्रस्तुत करें और सबके साथ कोड साझा करें।', 'قدّم درسك وشارك رمز الانضمام مع الجميع.'],
  listenerChoiceText: ['Join a class with a code, or listen on your own.', 'Rejoignez un cours avec un code ou écoutez en autonomie.', '用课堂码加入，或使用自己的麦克风独立听课。', 'Únete con un código o escucha por tu cuenta.', 'Entre com um código ou ouça por conta própria.', 'कोड से कक्षा में जुड़ें या खुद सुनें।', 'انضم برمز الصف أو استمع بشكل مستقل.'],
  joinCodeHelp: ['Enter the code created by the speaker.', 'Saisissez le code créé par l’intervenant.', '输入演讲者创建的课堂码。', 'Introduce el código creado por el presentador.', 'Digite o código criado pelo apresentador.', 'वक्ता द्वारा बनाया गया कोड दर्ज करें।', 'أدخل الرمز الذي أنشأه المتحدث.'],
  switchToListener: ['Switch to listener', 'Passer en mode auditeur', '切换为听众', 'Cambiar a oyente', 'Mudar para ouvinte', 'श्रोता बनें', 'التبديل إلى مستمع'],
  switchToSpeaker: ['Switch to speaker', 'Passer en mode intervenant', '切换为演讲者', 'Cambiar a presentador', 'Mudar para apresentador', 'वक्ता बनें', 'التبديل إلى متحدث'],
  accountMenu: ['Account and role', 'Compte et mode', '账号与角色', 'Cuenta y modo', 'Conta e modo', 'खाता और भूमिका', 'الحساب والدور'],
  switchNotice: ['Your sessions and settings stay with you.', 'Vos sessions et réglages sont conservés.', '课堂记录和设置都会保留。', 'Tus sesiones y ajustes se conservan.', 'Suas sessões e configurações são mantidas.', 'आपके सत्र और सेटिंग्स सुरक्षित रहते हैं।', 'تبقى جلساتك وإعداداتك محفوظة.'],
};
export const workspaceStrings = Object.fromEntries(['en', 'fr', 'zh', 'es', 'pt', 'hi', 'ar'].map((locale, i) => [locale, Object.fromEntries(Object.entries(rows).map(([key, values]) => [key, values[i]]))]));
