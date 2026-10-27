# Проверенные источники

Подборка из анализа 27–28 октября 2026 года. Перед выбором SDK, зависимостей или канала распространения перепроверять соответствующие официальные страницы. Версии библиотек в проекте еще не зафиксированы. Ссылки ниже не означают, что инструменты уже установлены.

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
