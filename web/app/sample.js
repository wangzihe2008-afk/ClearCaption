import { extendedStrings } from '../shared/extended-strings.js';
const lines = [
  ['Today, we are exploring inheritance in object-oriented programming.', 'Aujourd’hui, nous explorons l’héritage en programmation orientée objet.', '今天，我们来学习面向对象编程中的继承。'],
  ['Inheritance lets a new class reuse properties and methods from an existing class.', 'L’héritage permet à une nouvelle classe de réutiliser les propriétés et méthodes d’une classe existante.', '继承允许新类复用已有类的属性和方法。'],
  ['We call the existing class the parent, and the new class the child or subclass.', 'La classe existante est appelée classe parente, et la nouvelle classe, classe enfant ou sous-classe.', '已有的类叫作父类，新的类叫作子类。'],
  ['For example, an Animal class can define move and eat methods.', 'Par exemple, une classe Animal peut définir les méthodes move et eat.', '例如，Animal 类可以定义 move 和 eat 方法。'],
  ['A Dog class can inherit these methods and add its own bark method.', 'Une classe Dog peut hériter de ces méthodes et ajouter sa propre méthode bark.', 'Dog 类可以继承这些方法，再添加自己的 bark 方法。'],
  ['A subclass can also override a method to provide more specific behavior.', 'Une sous-classe peut aussi redéfinir une méthode pour fournir un comportement plus spécifique.', '子类也可以重写方法，提供更具体的行为。'],
  ['Use inheritance for an is-a relationship. A dog is an animal.', 'Utilisez l’héritage pour une relation « est un ». Un chien est un animal.', '当两个类是“是一种”的关系时，可以使用继承。狗是一种动物。'],
  ['For review, think about when composition might be a better choice than inheritance.', 'Pour réviser, réfléchissez aux situations où la composition serait préférable à l’héritage.', '复习时，可以想一想：在什么情况下，组合会比继承更合适？'],
];
const additionalLines = {
  es: [
    'Hoy exploramos la herencia en la programación orientada a objetos.',
    'La herencia permite a una clase nueva reutilizar propiedades y métodos de una clase existente.',
    'La clase existente es la clase padre; la nueva es la clase hija o subclase.',
    'Por ejemplo, una clase Animal puede definir los métodos move y eat.',
    'Una clase Dog puede heredar esos métodos y agregar su propio método bark.',
    'Una subclase también puede redefinir un método para ofrecer un comportamiento más específico.',
    'Usa la herencia para una relación «es un». Un perro es un animal.',
    'Para repasar, piensa cuándo sería mejor la composición que la herencia.',
  ],
  pt: [
    'Hoje vamos estudar herança na programação orientada a objetos.',
    'A herança permite que uma nova classe reutilize propriedades e métodos de uma classe existente.',
    'Chamamos a classe existente de classe pai e a nova de classe filha ou subclasse.',
    'Por exemplo, uma classe Animal pode definir os métodos move e eat.',
    'Uma classe Dog pode herdar esses métodos e adicionar seu próprio método bark.',
    'Uma subclasse também pode sobrescrever um método para oferecer um comportamento mais específico.',
    'Use herança para uma relação «é um». Um cão é um animal.',
    'Para revisar, pense em quando composição seria melhor que herança.',
  ],
  hi: [
    'आज हम ऑब्जेक्ट ओरिएंटेड प्रोग्रामिंग में इनहेरिटेंस सीखेंगे।',
    'इनहेरिटेंस से नई क्लास किसी मौजूदा क्लास की विशेषताएँ और मेथड फिर से इस्तेमाल कर सकती है।',
    'मौजूदा क्लास को पैरेंट क्लास और नई क्लास को चाइल्ड क्लास या सबक्लास कहते हैं।',
    'उदाहरण के लिए, Animal क्लास move और eat मेथड दे सकती है।',
    'Dog क्लास ये मेथड प्राप्त करके अपना bark मेथड जोड़ सकती है।',
    'सबक्लास किसी मेथड को अधिक विशिष्ट व्यवहार देने के लिए ओवरराइड भी कर सकती है।',
    'जब संबंध «एक प्रकार है» वाला हो, तब इनहेरिटेंस इस्तेमाल करें। कुत्ता एक जानवर है।',
    'दोहराने के लिए सोचें कि कब इनहेरिटेंस से बेहतर कंपोज़िशन होगा।',
  ],
  ar: [
    'اليوم نستكشف الوراثة في البرمجة كائنية التوجه.',
    'تتيح الوراثة للفئة الجديدة إعادة استخدام خصائص وأساليب فئة موجودة.',
    'نسمي الفئة الموجودة الفئة الأصلية، والجديدة الفئة الفرعية.',
    'على سبيل المثال، يمكن لفئة Animal تعريف الأسلوبين move وeat.',
    'يمكن لفئة Dog وراثة هذين الأسلوبين وإضافة الأسلوب bark الخاص بها.',
    'يمكن للفئة الفرعية أيضًا إعادة تعريف أسلوب لتقديم سلوك أكثر تحديدًا.',
    'استخدم الوراثة لعلاقة «هو نوع من». فالكلب حيوان.',
    'للمراجعة، فكّر متى يكون التركيب خيارًا أفضل من الوراثة.',
  ],
};
export const sampleTitle = { en: 'Understanding inheritance', fr: 'Comprendre l’héritage', zh: '理解面向对象编程中的继承', es: 'Comprender la herencia', pt: 'Entendendo a herança', hi: 'इनहेरिटेंस को समझना', ar: 'فهم الوراثة' };
export function sampleEntry(index, language = 'en') {
  const translations = { ...Object.fromEntries(Object.entries(extendedStrings).map(([code, values]) => [code, values['sampleLine' + index]])), en: lines[index][0], fr: lines[index][1], zh: lines[index][2], ...Object.fromEntries(Object.entries(additionalLines).map(([lang, values]) => [lang, values[index]])) };
  const spoken = language === 'auto' ? ['en', 'fr', 'zh', 'es', 'pt', 'hi', 'ar', 'en'][index] : language;
  return { id: crypto.randomUUID(), text: translations[spoken], translations, time: index * 12000 };
}
export const sampleCount = lines.length;
export const sampleNotes = {
  en: '# Understanding inheritance\n\n## Overview\nInheritance lets a class reuse and extend the behavior of another class.\n\n## Key ideas\n- Parent class: supplies shared properties and methods. [00:24]\n- Child class: inherits those features and may add its own. [00:24]\n- Example: Dog inherits move() and eat() from Animal and adds bark(). [00:36–00:48]\n- Overriding replaces an inherited method with more specific behavior. [01:00]\n- Inheritance represents an “is-a” relationship. [01:12]\n\n## Review question\nWhen might composition be a better choice than inheritance? [01:24]\n\nThese are prewritten sample notes, not an AI summary of your edits.',
  fr: '# Comprendre l’héritage\n\n## Vue d’ensemble\nL’héritage permet à une classe de réutiliser et d’étendre le comportement d’une autre.\n\n## Idées clés\n- Classe parente : fournit les propriétés et méthodes communes. [00:24]\n- Sous-classe : hérite de ces éléments et peut en ajouter. [00:24]\n- Exemple : Dog hérite de move() et eat() de Animal et ajoute bark(). [00:36–00:48]\n- Redéfinition : une méthode héritée reçoit un comportement plus spécifique. [01:00]\n- L’héritage représente une relation « est un ». [01:12]\n\n## Question de révision\nQuand la composition serait-elle préférable à l’héritage ? [01:24]\n\nCes notes sont préécrites et ne résument pas vos modifications avec l’IA.',
  zh: '# 理解继承\n\n## 内容概览\n继承让一个类复用并扩展另一个类的行为。\n\n## 重点\n- 父类提供共用的属性和方法。[00:24]\n- 子类继承这些特征，并可以添加自己的功能。[00:24]\n- 例子：Dog 继承 Animal 的 move() 和 eat()，再添加 bark()。[00:36–00:48]\n- 方法重写：用更具体的行为替换继承的方法。[01:00]\n- 继承表达“是一种”的关系。[01:12]\n\n## 复习问题\n什么情况下，组合会比继承更合适？[01:24]\n\n这是一份预设的示例笔记，并不是根据你的修改生成的 AI 总结。',
};
Object.assign(sampleNotes, {
  es: '# Comprender la herencia\n\n## Resumen\nLa herencia permite reutilizar y ampliar el comportamiento de otra clase.\n\n## Ideas clave\n- Una clase padre proporciona propiedades y métodos comunes.\n- Una subclase los hereda y puede agregar los suyos.\n- Dog hereda move() y eat() de Animal y agrega bark().\n- Una subclase puede redefinir un método heredado.\n\n## Pregunta\n¿Cuándo sería mejor usar composición en lugar de herencia?\n\nEstas notas son un ejemplo preescrito, no un resumen de tus cambios.',
  pt: '# Entendendo a herança\n\n## Visão geral\nA herança permite reutilizar e ampliar o comportamento de outra classe.\n\n## Ideias principais\n- A classe pai fornece propriedades e métodos compartilhados.\n- A subclasse os herda e pode adicionar novos métodos.\n- Dog herda move() e eat() de Animal e adiciona bark().\n- Uma subclasse pode sobrescrever um método herdado.\n\n## Pergunta\nQuando composição seria melhor do que herança?\n\nEstas anotações são um exemplo pronto, não um resumo das suas alterações.',
  hi: '# इनहेरिटेंस को समझना\n\n## सारांश\nइनहेरिटेंस से एक क्लास दूसरी क्लास के व्यवहार को फिर से इस्तेमाल और विस्तारित कर सकती है।\n\n## मुख्य बातें\n- पैरेंट क्लास साझा विशेषताएँ और मेथड देती है।\n- सबक्लास उन्हें प्राप्त करके अपने मेथड जोड़ सकती है।\n- Dog, Animal से move() और eat() लेकर bark() जोड़ती है।\n- सबक्लास प्राप्त मेथड को ओवरराइड कर सकती है।\n\n## सवाल\nकब इनहेरिटेंस की जगह कंपोज़िशन बेहतर होगा?\n\nये पहले से लिखे नमूना नोट्स हैं, आपके बदलावों का सारांश नहीं।',
  ar: '# فهم الوراثة\n\n## ملخص\nتسمح الوراثة لفئة بإعادة استخدام سلوك فئة أخرى وتوسيعه.\n\n## أفكار أساسية\n- توفر الفئة الأصلية خصائص وأساليب مشتركة.\n- ترثها الفئة الفرعية ويمكنها إضافة أساليب جديدة.\n- ترث Dog الأسلوبين move() وeat() من Animal وتضيف bark().\n- يمكن للفئة الفرعية إعادة تعريف أسلوب موروث.\n\n## سؤال\nمتى يكون التركيب أفضل من الوراثة؟\n\nهذه ملاحظات نموذجية مكتوبة مسبقًا وليست تلخيصًا لتعديلاتك.',
});

Object.assign(sampleTitle, Object.fromEntries(Object.entries(extendedStrings).map(([code, values]) => [code, values.sampleTitle])));
Object.assign(sampleNotes, Object.fromEntries(Object.entries(extendedStrings).map(([code, values]) => [code, values.sampleNotes])));
