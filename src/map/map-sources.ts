// Статическая регистрация только runtime-изображений; архив PDF в приложение не входит.
export const mapSources: Record<string, readonly number[]> = {
  'source-building': [require('../../assets/faculty-plan.jpg')],
  'sociology-smolny': [
    require('../../assets/maps/sociology-smolny/source-floor1.jpg'),
    require('../../assets/maps/sociology-smolny/source-floor2.jpg'),
    require('../../assets/maps/sociology-smolny/source-floor3.jpg'),
    require('../../assets/maps/sociology-smolny/source-floor4.jpg'),
  ],
};
