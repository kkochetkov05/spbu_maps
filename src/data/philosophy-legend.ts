import type { Room } from '../domain/map.ts';

// Нижняя легенда исходного JPG. Названия переданы по изображению, не как актуальный справочник.
export type LegendEntry = { number: string; description: string; roomId?: string };
export const legendEntries: readonly LegendEntry[] = [
  { number: '23', description: 'Кафедра истории славянских и балканских стран' },
  { number: '24', description: 'Кафедра истории народов стран СНГ' },
  { number: '92', roomId: 'phil-f2-r027', description: 'Кафедра этнографии и антропологии' },
  { number: '77', roomId: 'phil-f2-r036', description: 'Кафедра истории западноевропейского искусства' },
  { number: '88', roomId: 'phil-f2-r025', description: 'Кафедра исторического регионоведения' },
  { number: '73', roomId: 'phil-f2-r034', description: 'Кафедра археологии' },
  { number: '68', roomId: 'phil-f2-r001', description: 'Кафедра истории русского искусства' },
  { number: '62', roomId: 'phil-f2-r004', description: 'Кафедра истории России с древнейших времён до XX века' },
  { number: '60', roomId: 'phil-f2-r005', description: 'Кафедра источниковедения истории России' },
  { number: '51', roomId: 'phil-f2-r016', description: 'Кафедра новейшей истории России' },
  { number: '56', roomId: 'phil-f2-r007', description: 'Кафедра истории Нового и новейшего времени' },
  { number: '48', roomId: 'phil-f2-r038', description: 'Кафедра истории Древней Греции и Рима' },
  { number: '46', roomId: 'phil-f2-r039', description: 'Кафедра истории Средних веков' },
  { number: '45а', roomId: 'phil-f2-r053', description: 'Кафедра истории западноевропейской и русской культуры' },
  { number: '43', roomId: 'phil-f2-r054', description: 'Кафедра истории для преподавания на естественных и гуманитарных факультетах' },
  { number: '57', roomId: 'phil-f2-r013', description: 'Приёмная директора Института истории' },
  { number: '49', roomId: 'phil-f2-r017', description: 'Учебный отдел по направлению история' },
  { number: '53', roomId: 'phil-f2-r015', description: 'Управление по работе с молодёжью' },
  { number: '81', roomId: 'phil-f2-r062', description: 'Читальный зал' },
  { number: '173', roomId: 'phil-f3-r173', description: 'Приёмная директора Института философии' },
  { number: '145', roomId: 'phil-f3-r145', description: 'Учебный отдел по направлению философия' },
  { number: '129', roomId: 'phil-f3-r129', description: 'Компьютерный класс' },
  { number: '159', roomId: 'phil-f3-r159', description: 'Кабинет технических средств обучения' },
  { number: '104а', roomId: 'phil-f3-r104a', description: 'Кафедра этики' },
  { number: '104б', roomId: 'phil-f3-r104b', description: 'Кафедра логики' },
  { number: '110', roomId: 'phil-f3-r110', description: 'Кафедра философии и культурологии Востока' },
  { number: '119', roomId: 'phil-f3-r119', description: 'Кафедра еврейской культуры' },
  { number: '126', roomId: 'phil-f3-r126', description: 'Кафедра онтологии и теории познания' },
  { number: '134', roomId: 'phil-f3-r134', description: 'Кафедра конфликтологии' },
  { number: '140', roomId: 'phil-f3-r140', description: 'Кафедра русской философии и культуры' },
  { number: '146', roomId: 'phil-f3-r146', description: 'Кафедра музейного дела и охраны памятников' },
  { number: '163', roomId: 'phil-f3-r163', description: 'Кафедра культурологии, философии культуры и эстетики' },
  { number: '17', description: 'Кафедра философии религии и религиоведения' },
  { number: '18', roomId: 'phil-f1-north-18', description: 'Кафедра философской антропологии' },
  { number: '22', description: 'Кафедра философии науки и техники' },
  { number: '15', roomId: 'phil-f1-south-outer-15', description: 'Кафедра социальной философии и философии истории' },
  { number: '171', roomId: 'phil-f3-r171', description: 'Кафедра истории философии' },
];

const descriptionsById = new Map(legendEntries.flatMap((entry) => entry.roomId ? [[entry.roomId, entry.description] as const] : []));
export function withLegendDescriptions(rooms: readonly Room[]): readonly Room[] {
  return rooms.map((room) => {
    const description = descriptionsById.get(room.id);
    return description ? { ...room, description } : room;
  });
}
