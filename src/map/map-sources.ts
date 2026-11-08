// Статическая регистрация только runtime-изображений; архив PDF в приложение не входит.
export const mapSources: Record<string, readonly number[]> = {
  'politics-smolny': [require('../../assets/maps/politics-smolny/source-floors1-3.jpg')],
  'international-smolny': [require('../../assets/maps/international-smolny/source-floors1-3-screenshot.jpg')],
  'vo22-unconfirmed': [
    require('../../assets/maps/vo22-unconfirmed/source-floor1.jpg'),
    require('../../assets/maps/vo22-unconfirmed/source-floor2.jpg'),
    require('../../assets/maps/vo22-unconfirmed/source-floor3.jpg'),
    require('../../assets/maps/vo22-unconfirmed/source-floor4.jpg'),
    require('../../assets/maps/vo22-unconfirmed/source-floor5.jpg'),
    require('../../assets/maps/vo22-unconfirmed/source-floor1.jpg'),
  ],
  'decabristov16': [require('../../assets/maps/decabristov16/source.jpg')],
  'vo10-31-33': [require('../../assets/maps/vo10-31-33/source.jpg')],
  'management-mikhailovka': [require('../../assets/maps/management-mikhailovka/source-floor1.jpg'),require('../../assets/maps/management-mikhailovka/source-floor2.jpg')],
  'pmpu-peterhof': [
    require('../../assets/maps/pmpu-peterhof/source-floor1.jpg'),
    require('../../assets/maps/pmpu-peterhof/source-floor2.jpg'),
    require('../../assets/maps/pmpu-peterhof/source-floor3.jpg'),
    require('../../assets/maps/pmpu-peterhof/source-floor4.jpg'),
  ],
  'source-building': [require('../../assets/faculty-plan.jpg')],
  'chemistry-peterhof': [
    require('../../assets/maps/chemistry-peterhof/source-floor1.jpg'),
    require('../../assets/maps/chemistry-peterhof/source-floor2.jpg'),
    require('../../assets/maps/chemistry-peterhof/source-floor3.jpg'),
    require('../../assets/maps/chemistry-peterhof/source-floor4.jpg'),
  ],
  'sociology-smolny': [
    require('../../assets/maps/sociology-smolny/source-floor1.jpg'),
    require('../../assets/maps/sociology-smolny/source-floor2.jpg'),
    require('../../assets/maps/sociology-smolny/source-floor3.jpg'),
    require('../../assets/maps/sociology-smolny/source-floor4.jpg'),
  ],
};
