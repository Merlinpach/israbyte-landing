/* Client-only, localized message presets. Drafts live only in the page's memory. */
(() => {
  'use strict';
  const languages = ['he', 'ru', 'en'];
  const ui = {
    topic: ['נושא הפנייה', 'Тема обращения', 'Request topic'],
    topicHelp: ['בחרו נושא לקבלת טיוטה מתאימה.', 'Выберите тему — текст заполнится автоматически.', 'Choose a topic to prepare a message.'],
    choose: ['בחרו תחילה שירות', 'Сначала выберите услугу', 'Choose a service first'],
    email: ['דוא״ל', 'На почту', 'Email']
  };
  // Each preset has a stable identifier, localized label, and a ready-to-send message.
  const scenarios = {
    s1_title: [
      ['general', ['תמיכת IT לעסק', 'ИТ-поддержка бизнеса', 'Business IT support'], ['אני מעוניין בתמיכת IT לעסק, כולל תחזוקה שוטפת ותמיכה לעובדים. אשמח לתאם שיחת ייעוץ.', 'Нужна IT-поддержка для бизнеса: обслуживание инфраструктуры и помощь сотрудникам. Хотелось бы обсудить условия.', 'I need IT support for my business, including ongoing maintenance and employee support. Please contact me to discuss options.']],
      ['office365', ['Microsoft 365 / Office 365', 'Microsoft 365 / Office 365', 'Microsoft 365 / Office 365'], ['נדרשת עזרה בהגדרה, ניהול או פתרון תקלה ב-Microsoft 365 (Office 365) לעסק. אשמח לייעוץ.', 'Нужна помощь с настройкой, администрированием или устранением неполадок Microsoft 365 (Office 365) в компании. Прошу связаться со мной.', 'I need assistance with Microsoft 365 (Office 365) setup, administration or troubleshooting for my business. Please contact me.']],
      ['network', ['רשתות ושרתים', 'Сети и серверы', 'Networks and servers'], ['נדרשת עזרה בהתקנה, תחזוקה או פתרון תקלה ברשת או בשרתים של העסק.', 'Нужна помощь с настройкой, обслуживанием или диагностикой корпоративной сети и серверов.', 'I need help setting up, maintaining or troubleshooting our business network and servers.']],
      ['security', ['אבטחת מידע וגיבויים', 'Кибербезопасность и резервное копирование', 'Security and backups'], ['אשמח לבדוק פתרונות לאבטחת מידע, גיבוי ושחזור לעסק.', 'Хочу обсудить защиту IT-инфраструктуры, резервное копирование и восстановление данных.', 'I would like to discuss IT security, backups and recovery for my business.']],
      ['helpdesk', ['תמיכה מרחוק / Help Desk', 'Удалённая поддержка / Help Desk', 'Remote support / Help Desk'], ['נדרשת תמיכה טכנית לעובדים מרחוק וטיפול בתקלות מחשוב.', 'Нужна удалённая техническая поддержка сотрудников и помощь с текущими IT-сбоями.', 'I need remote technical support for employees and help resolving day-to-day IT issues.']],
      ['audit', ['סקר IT', 'IT-аудит', 'IT audit'], ['אני מעוניין בסקר תשתיות המחשוב והמלצות לשיפור מערך ה-IT של העסק.', 'Хочу провести аудит IT-инфраструктуры и получить рекомендации по её улучшению.', 'I would like an IT infrastructure assessment and recommendations for improvement.']]
    ],
    s2_title: [
      ['general', ['בחירת ציוד', 'Подбор оборудования', 'Equipment selection'], ['אני מעוניין בהמלצה ובהצעת מחיר לציוד מחשוב המתאים לצרכים שלי.', 'Нужен подбор компьютерного оборудования под мои задачи и предложение по стоимости.', 'I would like recommendations and a quote for IT equipment suited to my needs.']],
      ['pc', ['מחשבים ותחנות עבודה', 'ПК, ноутбуки и рабочие станции', 'PCs, laptops and workstations'], ['אשמח לקבל הצעת מחיר למחשבים או תחנות עבודה, כולל הרכבה והגדרה לפי הצורך.', 'Нужны компьютеры или рабочие станции с подбором конфигурации, сборкой и настройкой при необходимости.', 'I need computers or workstations with suitable specifications, assembly and setup as needed.']],
      ['server', ['שרתים וציוד רשת', 'Серверы и сетевое оборудование', 'Servers and network hardware'], ['נדרשת המלצה ואספקה של שרתים או ציוד רשת לפי דרישות התשתית.', 'Нужен подбор и поставка серверов или сетевого оборудования под требования инфраструктуры.', 'I need recommendations and supply of servers or networking equipment for my infrastructure.']],
      ['peripherals', ['מסכים וציוד היקפי', 'Мониторы, планшеты и периферия', 'Monitors, tablets and peripherals'], ['אני מעוניין במסכים, טאבלטים או ציוד היקפי המתאים לצורכי העבודה.', 'Нужно подобрать мониторы, планшеты или периферию для рабочих задач.', 'I need help selecting monitors, tablets or peripherals for work.']]
    ],
    s3_title: [
      ['general', ['תמיכה למשתמש ביתי', 'Помощь частному клиенту', 'Home IT support'], ['נדרשת עזרה במחשב או ברשת הביתית. אשמח לתאם ייעוץ ובדיקה.', 'Нужна помощь с домашним компьютером или сетью. Прошу связаться со мной для консультации.', 'I need help with my home computer or network. Please contact me for a consultation.']],
      ['repair', ['תיקון ושדרוג מחשב', 'Ремонт и апгрейд компьютера', 'Computer repair and upgrades'], ['נדרשת בדיקה, תיקון או שדרוג של המחשב שלי. אשמח לקבל המלצה והצעת מחיר.', 'Нужна диагностика, ремонт или апгрейд компьютера. Хотелось бы получить рекомендации и предложение.', 'I need computer diagnostics, repair or an upgrade. Please advise on suitable options and costs.']],
      ['wifi', ['Wi-Fi ורשת ביתית', 'Wi-Fi и домашняя сеть', 'Wi-Fi and home networking'], ['נדרשת עזרה בהגדרת Wi-Fi, בנתב או בפתרון בעיות קליטה ומהירות בבית.', 'Нужна помощь с настройкой Wi-Fi, роутером или проблемами покрытия и скорости домашней сети.', 'I need help with Wi-Fi, router configuration or home network coverage and speed issues.']],
      ['software', ['Windows / Office ותוכנות', 'Windows, Office и программы', 'Windows, Office and software'], ['נדרשת עזרה בהתקנה, הגדרה או פתרון תקלות ב-Windows, Office או תוכנות אחרות.', 'Нужна помощь с установкой, настройкой или неполадками Windows, Office либо других программ.', 'I need help installing, configuring or troubleshooting Windows, Office or other software.']]
    ],
    p1_title: [
      ['general', ['הסכם שירות GOLD', 'Годовой договор GOLD', 'Annual GOLD contract'], ['אני מעוניין בפרטים והצעת מחיר להסכם השירות השנתי GOLD עבור העסק שלי.', 'Интересует годовой договор SLA GOLD для бизнеса. Прошу предложить условия обслуживания.', 'I would like details and a quote for an annual GOLD SLA contract for my business.']],
      ['maintenance', ['תחזוקה ותמיכה שוטפת', 'Регулярное обслуживание', 'Ongoing maintenance'], ['אשמח לדון בתחזוקה מונעת, תמיכה מרחוק והגעה לאתר במסגרת הסכם שירות שנתי.', 'Хочу обсудить профилактику, удалённый Help Desk и выезды в рамках годового обслуживания.', 'I would like to discuss preventive maintenance, remote Help Desk and on-site support under an annual contract.']]
    ],
    p2_title: [
      ['general', ['רכישת חבילת שעות', 'Пакет часов', 'Prepaid hours bank'], ['אני מעוניין בחבילת שעות לתמיכה טכנית בהתאם לצורכי העסק או הבית.', 'Интересует пакет часов для технической поддержки бизнеса или дома. Прошу уточнить условия.', 'I am interested in a prepaid hours bank for business or home technical support. Please share the terms.']],
      ['remote', ['סיוע לפי צורך', 'Удалённая помощь по необходимости', 'On-demand remote assistance'], ['נדרש סיוע מרחוק לפי צורך, ללא התחייבות להסכם שנתי.', 'Нужна удалённая помощь по возникающим задачам без годового договора.', 'I need on-demand remote assistance without an annual contract.']]
    ],
    p3_title: [
      ['general', ['קריאה חד-פעמית', 'Разовое обращение', 'One-time support request'], ['נדרשת תמיכה חד-פעמית בבעיית מחשוב. אשמח לתאם את הטיפול.', 'Нужна разовая помощь с IT-задачей. Прошу связаться со мной для согласования.', 'I need one-time support with an IT issue. Please contact me to arrange assistance.']],
      ['onsite', ['הגעה לאתר', 'Выезд специалиста', 'On-site visit'], ['נדרשת הגעה של טכנאי לאתר לצורך בדיקה או פתרון תקלה.', 'Нужен выезд специалиста для диагностики или устранения неполадок.', 'I need an on-site technician for diagnostics or troubleshooting.']],
      ['project', ['פרויקט IT', 'IT-проект', 'IT project'], ['אני מעוניין לדון בפרויקט מחשוב, בהיקף העבודה ובקבלת הצעת מחיר.', 'Хочу обсудить IT-проект, объём работ и коммерческое предложение.', 'I would like to discuss an IT project, its scope and a quote.']]
    ]
  };

  const local = (values, language) => values[Math.max(0, languages.indexOf(language))];
  const getTopics = category => Object.prototype.hasOwnProperty.call(scenarios, category) ? scenarios[category] : [];
  const encode = value => {
    // Replacing any isolated UTF-16 surrogate keeps URI generation safe even if a paste
    // ends exactly at the textarea's code-unit maxlength.
    const text = Array.from(String(value), c => c.length === 1 && /[\uD800-\uDFFF]/.test(c) ? '\uFFFD' : c).join('');
    return encodeURIComponent(text);
  };
  const address = value => /^[A-Za-z0-9._+%-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value || '') ? value : 'pasha@israbyte.net';
  const mailLink = (recipient, subject = '', body = '') => {
    const base = 'mailto:' + encode(address(recipient)).replace(/%40/g, '@');
    return subject || body ? base + '?subject=' + encode(subject.replace(/[\r\n]+/g, ' ')) + '&body=' + encode(body.replace(/\r?\n/g, '\r\n')) : base;
  };

  // Preserve changes for a previously selected topic while switching between prepared
  // drafts. Never rewrite an edited message just because the language changes.
  function draftStore() {
    const drafts = new Map();
    let current = '', generated = '';
    return {
      select(key, template, existing) {
        const edited = existing !== generated;
        if (current && edited) drafts.set(current, existing);
        else if (current) drafts.delete(current);
        const initial = !current && existing ? existing : undefined;
        current = key;
        generated = template;
        if (initial !== undefined) drafts.set(key, initial);
        return drafts.has(key) ? drafts.get(key) : template;
      }
    };
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { languages, ui, scenarios, local, getTopics, mailLink, draftStore };
    return;
  }

  const form = document.getElementById('quote-form');
  if (!form) return;
  const service = document.getElementById('quote-service');
  const topic = document.getElementById('quote-topic');
  const topicField = form.querySelector('.request-topic-field');
  const details = document.getElementById('quote-details');
  const mail = document.getElementById('quote-mail');
  if (!service || !topic || !topicField || !details || !mail) return;
  const drafts = draftStore();
  const lastTopics = new Map();
  let selectedCategory = '';
  const lang = () => document.documentElement.lang;
  const dict = () => translations[lang()] || translations.he;

  function updateMail() {
    const t = dict();
    const serviceName = t[service.value];
    if (!serviceName) {
      mail.href = mailLink(t.ft_email, '', details.value.trim());
      return;
    }
    const subject = t.quote_subject + ': ' + serviceName;
    const text = details.value.trim();
    const message = [t.quote_greeting, subject, text ? t.quote_message + ': ' + text : ''].filter(Boolean).join('\n');
    mail.href = mailLink(t.ft_email, subject, message);
  }

  function renderDraft() {
    const category = service.value;
    const selected = getTopics(category).find(item => item[0] === topic.value);
    if (selected) {
      lastTopics.set(category, selected[0]);
      details.value = drafts.select(category + '/' + selected[0], local(selected[2], lang()), details.value);
    }
    updateMail();
  }

  function renderTopics() {
    const category = service.value;
    const old = selectedCategory === category ? topic.value : lastTopics.get(category);
    const available = getTopics(category);
    selectedCategory = category;
    topic.replaceChildren();
    for (const [id, labels] of available) topic.add(new Option(local(labels, lang()), id));
    if (!available.length) {
      topic.add(new Option(local(ui.choose, lang()), ''));
      topic.disabled = true;
    } else {
      topic.disabled = false;
      topic.value = available.some(item => item[0] === old) ? old : available[0][0];
    }
    renderDraft();
  }

  function translate() {
    document.querySelectorAll('[data-request-ui]').forEach(el => {
      const values = ui[el.dataset.requestUi];
      if (values) el.textContent = local(values, lang());
    });
    // Reapply encoded recipient links after site.js's language/contact update.
    document.querySelectorAll('a.btn-mail:not(#quote-mail)').forEach(el => {
      el.href = mailLink(dict().ft_email);
    });
    renderTopics();
  }

  topicField.hidden = false;
  service.addEventListener('change', renderTopics);
  topic.addEventListener('change', renderDraft);
  details.addEventListener('input', updateMail);
  document.addEventListener('israbyte:language', translate);
  // Mail links use site.js's existing same-origin editor-preview external-link guard.
  translate();
})();
