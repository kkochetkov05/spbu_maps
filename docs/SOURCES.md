# Проверенные источники

## Ориентация iOS Modal — 06.11.2026

Для исправления поиска и «О карте» проверены [Modal RN 0.88 — supportedOrientations](https://reactnative.dev/docs/0.88/modal#supportedorientations) через Context7 и установленный React Native 0.88.0 (`Modal.js`, generated Props). По умолчанию Modal поддерживает portrait; список дополнительно ограничен Info.plist приложения. В полноэкранных/прозрачных окнах явно разрешены portrait и обе landscape. Визуальный результат относится к iPhone Simulator.

## Подготовленный слой карты — 04.11.2026

Через Context7 прочитаны официальные материалы React Native 0.88: [кэширование View на Android/iOS](https://reactnative.dev/docs/view#rendertohardwaretextureandroid), [PixelRatio](https://reactnative.dev/docs/pixelratio) и [Animated](https://reactnative.dev/docs/animated). API сверены с установленными типами/кодом. Кэширование слоя допускает повторное использование при трансформациях, но требует памяти; документация рекомендует измерять затраты и освобождать кэш, когда он не нужен. Эксперимент удерживает его только в активном векторном режиме для повторных жестов; см. ARCHITECTURE.md.

В установленном react-native-svg 15.16.0 проверен Android SvgView.drawOutput: bitmap ARGB_8888 создаётся по фактическим размерам View. Это основание учитывать плотность пикселей и отдельный RGBA-буфер при увеличении SVG. Бюджет 4096 px / 24 МиБ выбран в проекте, не обещан документацией и не заменяет профиль памяти телефона.

## Фирменный стиль СПбГУ

[Дизайн-шаблоны СПбГУ](https://pr.spbu.ru/design-templates) прочитаны 28.10.2026 через браузер, включая вкладки рекомендаций; прямой веб-запрос вернул 403. Выжимка и ссылки на официальные материалы — в [brand-guidelines.md](brand-guidelines.md). Содержимое ZIP-архивов пока не проверялось. Основной стиль не подменяется юбилейным стилем или стилем отдельного подразделения.

Подборка из анализа 27–28 октября 2026 года, дополнена при реализации M0.1. Перед изменением SDK, зависимостей или канала распространения перепроверять соответствующие официальные страницы. Версии M0.1 зафиксированы в package.json/lockfile; ссылки ниже не означают наличия всех инструментов сборки.

## Проверка старта M0.1 — 28.10.2026

- [Expo: создание проекта](https://docs.expo.dev/get-started/create-a-project/) и [шаблоны create-expo-app](https://docs.expo.dev/more/create-expo/) прочитаны напрямую и через Context7. Первоначально по переходной инструкции выбран blank-typescript@sdk-57. **Эта рекомендация не подошла устройству автора:** его Expo Go сообщил поддержку только SDK 58. Фактический клиент имеет приоритет перед предположением о переходном периоде.
- Проект переведён на SDK 58 по [официальной процедуре обновления](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) и [заметкам SDK 58](https://expo.dev/changelog/sdk-58): обновление Expo, затем `expo install --fix` и Expo Doctor. Текущие версии сверены с официальными npm-пакетами [expo](https://www.npmjs.com/package/expo), [шаблоном SDK 58](https://www.npmjs.com/package/expo-template-blank-typescript) и [React Native](https://www.npmjs.com/package/react-native): Expo 58.0.20 / RN 0.88.0 / React 19.3.0. Нативные каталоги ещё не генерировались, миграция собственного AppDelegate не потребовалась.
- [Совместимость Expo Go](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) требует совпадения SDK проекта с клиентом. На iPhone автора фактически установлен клиент SDK 58; его сообщение об ошибке заменяет прежнее допущение о доступности SDK 57. README теперь предлагает обновлённый проект и перезапуск Metro, без установки старого iOS-клиента. Успешный повторный показ экрана пока не подтверждён.
- [React Native: PanResponder](https://reactnative.dev/docs/panresponder), [события касаний](https://reactnative.dev/docs/gesture-responder-system) и [Animated.ValueXY](https://reactnative.dev/docs/animatedvaluexy) сверены через Context7; используются штатные средства React Native без браузерных API. Точные типы дополнительно проверены по установленному RN 0.88.0 (после обновления идентификатор касания имеет числовой тип, результат resolveAssetSource может отсутствовать).
- [Официальный индекс Node](https://nodejs.org/dist/index.json): Node 24.22.1 помечен LTS. Проверки выполнялись на нём через локальный npm-кэш; установленный системный Node 26.12.1 не LTS.
- `npm audit` выявил предупреждения [deepmerge](https://github.com/advisories/GHSA-gcqx-w48m-w2h4) и [zod](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) в инструментах Expo; это результат аудита установленного дерева, а не проверка эксплуатируемости приложения. Совместимое исправление пока не применено, см. PROJECT_STATE.md.

## Визуальные материалы и шрифты

- Все 6 предоставленных автором скриншотов в `itmo_reference` просмотрены как изображения; разбор каждого — в [UI_GUIDELINES.md](UI_GUIDELINES.md). Это прямые визуальные данные об интерфейсе, а не доказательства реализации/алгоритмов/поддержки Android у аналога.
- [Expo Font для SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/font/) и примеры useFonts сверены напрямую и через Context7. Использован совместимый expo-font 58.0.10; он доступен в Expo Go, нативный запуск в этой среде не выполнен.
- Open Sans Regular/SemiBold взяты из репозитория Expo Google Fonts; точные файлы, метаданные с кириллицей и сохранённые лицензии перечислены в [assets/fonts/README.md](../assets/fonts/README.md). Это локальные ресурсы приложения, сетевого запроса за шрифтом во время работы нет.

## M0.2: SVG и подготовка собственных сборок

- При продолжении приёмки 28.10.2026 повторно сверены [локальные команды Expo](https://docs.expo.dev/guides/local-app-development/) через Context7 и официальную страницу, [Release](https://docs.expo.dev/guides/local-app-production/), [совместимость Xcode](https://developer.apple.com/xcode/system-requirements), [SDK Manager Android](https://developer.android.com/studio/intro/update#sdk-manager), [CocoaPods](https://guides.cocoapods.org/using/getting-started.html) и [формула Homebrew](https://formulae.brew.sh/formula/cocoapods). Флаги дополнительно проверены через --help установленного CLI. Конкретные Android API 37 / Build Tools 37.0.0 / NDK 27.1.12297006 взяты из локального RN version catalog, подключаемого Expo; это требования текущего проекта, не перенос версий из общего руководства. Нативная компиляция по-прежнему не выполнена.

- [react-native-svg: Polygon / Text / viewBox](https://github.com/software-mansion/react-native-svg/blob/main/USAGE.md) проверены через Context7. Установленная Expo-совместимая версия 15.16.0 подтверждена `expo install --check`. Используются прямые примитивы, без предположения о событиях произвольного импортированного SVG.
- [Expo: локальные сборки](https://docs.expo.dev/guides/local-app-development/) и [Release](https://docs.expo.dev/guides/local-app-production/) — отличия генерации/компиляции/подписи. Флаги prebuild, run:android и run:ios дополнительно сверены с --help установленного Expo CLI. Prebuild выполнен, реальные Release-сборки не запускались.
- [Результаты проверок](TEST_RESULTS.md) отдельно фиксируют принятие M0.1 автором и ожидаемую приёмку нового M0.2. Геометрия/происхождение — [MAP_DATA.md](MAP_DATA.md).

## Основной стек

- [React Native: Get Started](https://reactnative.dev/docs/environment-setup) — рекомендуемый старт с фреймворком, в том числе Expo.
- [React Native: TypeScript](https://reactnative.dev/docs/typescript) — TypeScript в новых проектах.
- [React Native: платформенные различия](https://reactnative.dev/docs/platform-specific-code) — общий код и отдельные платформенные части.
- [Expo: учебный проект](https://docs.expo.dev/tutorial/introduction/) — введение в экосистему; не считать требованием создавать веб-версию нашего приложения.
- [Expo: react-native-svg](https://docs.expo.dev/versions/latest/sdk/svg/) — отрисовка и интерактивность SVG; поддержку нужного экспорта проверить экспериментом.
- [Expo: FileSystem](https://docs.expo.dev/versions/latest/sdk/filesystem/) — чтение, загрузка и каталоги файлов; постоянный document отличается от очищаемого cache.
- [Expo: development builds](https://docs.expo.dev/develop/development-builds/introduction/) — собственные сборки и отличие от Expo Go.
- [Expo: preview-сборки](https://docs.expo.dev/tutorial/eas/internal-distribution-builds/) — сценарии проверки без dev-сервера; облачный сервис не является обязательным решением проекта.
- [Apple: аккаунт разработчика](https://developer.apple.com/help/account/basics/about-your-developer-account/) — личное тестирование, подпись и ограничения Personal Team. Проверять действительность установки перед защитой.
- [Inkscape: трассировка](https://inkscape-manuals.readthedocs.io/en/latest/tracing-an-image.html) — получение контуров; не восстановление дверей и навигационного графа.

## Референс ITMO Map

Исходная ссылка пользователя: [британская страница](https://apps.apple.com/gb/app/itmo-map/id1642082361). Она не загрузилась через инструмент; прочитана [американская страница с тем же ID](https://apps.apple.com/us/app/itmo-map/id1642082361).

Описание и история версий подтверждали помощь в поиске аудитории/студофиса, навигацию по корпусу на Гривцова, входы на картах и обновление карт внутри приложения. Установленное приложение не испытывалось. Не установлены его стек, алгоритм, офлайн, автоматическое позиционирование и конкретный вид текстового поиска. Не приписывать эти свойства референсу.

## Обоснование учебного выбора

Настройки Codex и стартовый промпт вынесены в [CODEX_START.md](../CODEX_START.md). Официальные [рекомендации по выбору модели](https://developers.openai.com/api/docs/guides/model-selection) и [уровням усилия](https://developers.openai.com/api/docs/guides/reasoning) прочитаны 28.10.2026. Выбор Sol + Medium — рекомендация для работы над проектом; оптимальность на его задачах пока не измерялась.

[Shopify: пять лет React Native](https://shopify.engineering/five-years-of-react-native-at-shopify) — отчет от января 2025 года о коммерческом использовании RN. Это пример применения, а не статистика начальных вакансий или доказательство превосходства над Flutter. Ценность выбранного стека для автора — интерес к мобильной разработке и переносимые основы JS/TS/React.

Для исправления справки Android проверены [Modal RN 0.88](https://reactnative.dev/docs/0.88/modal#navigationbartranslucent) и Context7: navigationBarTranslucent требует также statusBarTranslucent. Свойства проверены по установленному React Native; их визуальный результат на Samsung ещё не подтверждён.

Для полного второго этажа M0.3 через Context7 повторно проверены [react-native-svg: fillRule и Text](https://github.com/software-mansion/react-native-svg/blob/main/USAGE.md): Path с evenodd исключает внутренний двор, текст служебных фигур поворачивается transform. Типы подтверждены установленной 15.16.0; нативный показ расширенного этажа пока не проверен. План перерисован вручную по локальному JPG, не по внешним источникам.

Для нового сценария карточки/маршрута проверен [BackHandler RN 0.88](https://reactnative.dev/docs/0.88/backhandler) через Context7: обработчик возвращает true, подписка удаляется через remove; открытый Modal обрабатывает Back через onRequestClose. Расчёт Дейкстры/геометрии написан без новых библиотек. Условные двери разрешены прямым сообщением автора, не получены из внешнего источника и не считаются обследованными.

Для поиска маршрута сверены через Context7 [FlatList/ScrollView: keyboardShouldPersistTaps](https://reactnative.dev/docs/0.88/scrollview#keyboardshouldpersisttaps), [KeyboardAvoidingView](https://reactnative.dev/docs/0.88/keyboardavoidingview) и [TextInput](https://reactnative.dev/docs/0.88/textinput). В установленном RN 0.88 для ref использован экспортированный TextInputInstance; типы прошли. Работа клавиатуры на физических устройствах после добавления поиска пока не подтверждена.

Для Android-исправления жестов через Context7 проверен [Gesture Responder System RN 0.88](https://reactnative.dev/docs/0.88/gesture-responder-system): locationX/locationY относятся к элементу, pageX/pageY — к корневому элементу. Прямое открытие страницы через веб-инструмент вернуло ошибку; выдержки получены из официального react-native-website в Context7. Это подтверждает смысл полей, но не доказывает конкретную причину поведения на Android автора.


## Вешалка для раздевалок первого этажа

28.10.2026 использован [официальный SVG Tabler Icons hanger](https://github.com/tabler/tabler-icons/blob/main/icons/outline/hanger.svg), проверена [лицензия MIT](https://github.com/tabler/tabler-icons/blob/main/LICENSE). Локальная копия, атрибуция и полный текст — [assets/icons/README.md](../assets/icons/README.md). В код взят один путь с общей проектной обводкой; отдельный npm-пакет не устанавливался. Это источник значка, не данных здания.
