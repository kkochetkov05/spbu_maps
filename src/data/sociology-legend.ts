// Подписи и цветовая легенда PDF; привязки к ID, а не к неоднозначному голому номеру.
export const sociologyDescriptions: Readonly<Record<string, string>> = {
  'sociology-smolny-f1-r108': 'Аудитория',
  'sociology-smolny-f1-r135': 'Аудитория',
  'sociology-smolny-f1-r137': 'Аудитория',
  'sociology-smolny-f1-r138': 'Аудитория',
  'sociology-smolny-f1-r142': 'Аудитория',
  'sociology-smolny-f1-r143': 'Аудитория',
  'sociology-smolny-f2-r219': 'Кафедра теории и практики социальной работы',
  'sociology-smolny-f2-r215': 'Кафедра прикладной и отраслевой социологии',
  'sociology-smolny-f2-r211': 'Кафедра социального управления и планирования',
  'sociology-smolny-f2-r209': 'Кафедра политических и социальных процессов',
  'sociology-smolny-f2-r202': 'Кафедра экономической социологии',
  'sociology-smolny-f2-r244': 'Социологическая клиника',
  'sociology-smolny-f2-r256': 'Кафедра социального анализа и математических методов в социологии',
  'sociology-smolny-f2-r204': 'Учебный отдел',
  'sociology-smolny-f2-r206': 'Учебный отдел',
  'sociology-smolny-f2-r208': 'Учебный отдел',
  'sociology-smolny-f2-r210': 'Учебный отдел',
  'sociology-smolny-f2-r259': 'Деканат',
  'sociology-smolny-f2-r260': 'Деканат',
  'sociology-smolny-f2-r262': 'Деканат',
  'sociology-smolny-f3-r325': 'Кафедра сравнительной социологии',
};

// Организационные подписи ищутся по названию; цветовые категории остаются описаниями карточки.
export const sociologyNames: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(sociologyDescriptions).filter(([, text]) => text.startsWith('Кафедра ') || text === 'Социологическая клиника'),
);
