/* Service-specific guidance on both the landing deck and direct detail URLs.
   Each shortcut opens the existing composer; the page router owns navigation. */
(() => {
  'use strict';
  const paths = {
    s1: {
      scene: 'business',
      prompt: {he: 'במה דרושה עזרה?', ru: 'Какая задача у компании?', en: 'What does your business need?'},
      links: [
        ['audit', 'סקר IT', 'IT-аудит', 'IT audit'],
        ['office365', 'Microsoft 365', 'Microsoft 365', 'Microsoft 365'],
        ['network', 'רשתות ושרתים', 'Сети и серверы', 'Networks & servers'],
        ['security', 'גיבוי ואבטחה', 'Защита и бэкапы', 'Security & backups'],
        ['helpdesk', 'תמיכה לעובדים', 'Help Desk', 'Help Desk']
      ],
      ru: [
        'Обсудить поддержку',
        ['Обследуем сеть', 'Проверим серверы, рабочие места и резервное копирование.'],
        ['Составим план поддержки', 'Согласуем приоритеты, график профилактики и сроки реакции.'],
        ['Подключим сотрудников', 'Покажем команде, как обращаться в Help Desk и сообщать о сбоях.']
      ],
      en: [
        'Discuss IT support',
        ['Assess your network', 'We review servers, workstations and backups.'],
        ['Plan support', 'We agree on priorities, preventive checks and response times.'],
        ['Connect your team', 'We show staff how to reach the Help Desk and report issues.']
      ]
    },
    s2: {
      scene: 'equipment',
      prompt: {he: 'היכן ישמש המחשב?', ru: 'Где будет работать компьютер?', en: 'Where will you use the computer?'},
      links: [
        ['officepc', 'במשרד', 'В офисе', 'Office'],
        ['industrialpc', 'בייצור', 'На производстве', 'Production site'],
        ['homepc', 'בבית', 'Дома', 'Home']
      ],
      ru: [
        'Подобрать компьютер',
        ['Задачи и бюджет', 'Уточним, какие программы и устройства вы используете.'],
        ['Конфигурация', 'Подберём совместимые комплектующие и согласуем стоимость.'],
        ['Сборка и проверка', 'Соберём компьютер, установим согласованные программы и проверим работу.']
      ],
      en: [
        'Choose a computer',
        ['Needs and budget', 'Tell us about your applications and devices.'],
        ['Configuration', 'We select compatible parts and confirm the price with you.'],
        ['Assembly and testing', 'We build the PC, install the agreed software and test the system.']
      ]
    },
    s3: {
      scene: 'home',
      prompt: {he: 'מה קרה?', ru: 'Что случилось?', en: 'What’s happening?'},
      links: [
        ['slow', 'המחשב איטי', 'Компьютер тормозит', 'Slow computer'],
        ['disconnect', 'ה־Wi-Fi מתנתק', 'Пропадает Wi-Fi', 'Wi-Fi drops out'],
        ['office', 'תקלה ב־Office', 'Не работает Office', 'Office won’t open'],
        ['upgrade', 'שדרוג מחשב', 'Нужен апгрейд', 'PC upgrade'],
        ['power', 'המחשב הנייד לא נדלק', 'Ноутбук не включается', 'Laptop won’t turn on']
      ],
      ru: [
        'Описать проблему',
        ['Разберёмся в симптомах', 'Уточним, что перестало работать и когда появилась проблема.'],
        ['Выберем способ помощи', 'Обсудим удалённую проверку или выезд и согласуем стоимость.'],
        ['Проверим результат', 'Вместе убедимся, что устройство или программа снова работает.']
      ],
      en: [
        'Describe the problem',
        ['Identify the issue', 'Tell us what went wrong and when it started.'],
        ['Choose a way to help', 'We discuss remote support or a visit and agree on the cost.'],
        ['Check the result', 'Together we check that your device or app is working again.']
      ]
    }
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = paths;
    return;
  }

  const form = document.getElementById('quote-form');
  const select = document.getElementById('quote-service');
  if (!form || !select) return;
  const languages = ['he', 'ru', 'en'];
  const initialText = Object.fromEntries(languages.map(lang => [lang, {...translations[lang]}]));
  // The original translated fields stay in place, including approved Hebrew
  // copy. Respect live edits to them in the same-origin content editor.
  function describe(el, value, lang) {
    const key = el?.dataset.i18n;
    if (key && initialText[lang][key] === translations[lang][key]) el.textContent = value;
  }
  function ordinaryClick(e) {
    return !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
  }
  for (const [key, path] of Object.entries(paths)) {
    const direct = document.body.dataset.servicePage === key;
    const panel = direct ? document.querySelector('main') : document.getElementById('detail-' + path.scene);
    if (!panel) continue;
    const copy = panel.querySelector(direct ? '.detail-hero-grid > div:first-child' : '.detail-copy');
    const cta = copy?.querySelector('[data-i18n="request"]');
    if (!cta) continue;
    const category = key + '_title';
    // Standalone CTAs have no data-service listener in site.js. Re-entering
    // after choosing a different category should restore this service's draft.
    if (direct) cta.addEventListener('click', event => {
      if (ordinaryClick(event) && select.value !== category) {
        select.value = category;
        select.dispatchEvent(new Event('change', {bubbles: true}));
      }
    });
    const group = document.createElement('div');
    group.className = 'service-paths';
    group.setAttribute('role', 'group');
    const title = document.createElement('strong');
    title.id = 'path-' + path.scene;
    group.setAttribute('aria-labelledby', title.id);
    group.append(title);
    const links = path.links.map(([id]) => {
      const link = document.createElement('a');
      link.href = '#quote';
      link.dataset.requestTopic = id;
      link.addEventListener('click', event => {
        if (ordinaryClick(event)) form.dispatchEvent(new CustomEvent('israbyte:request-topic', {detail: {category, id}}));
      });
      group.append(link);
      return link;
    });
    copy.append(group);
    function localize() {
      const lang = document.documentElement.lang;
      title.textContent = path.prompt[lang];
      links.forEach((link, i) => {link.textContent = path.links[i][1 + languages.indexOf(lang)];});
      if (!path[lang]) return;
      const [label, ...steps] = path[lang];
      describe(cta, label, lang);
      steps.forEach(([heading, description], index) => {
        const field = 'step' + (index + 1);
        describe(panel.querySelector('[data-i18n="' + field + '"]'), heading, lang);
        describe(panel.querySelector('[data-i18n="' + field + '_desc"]'), description, lang);
      });
    }
    document.addEventListener('israbyte:language', localize);
    localize();
  }
})();
