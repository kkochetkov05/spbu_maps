import { buildings, type BuildingMap } from '../data/buildings';
import { MapDropdown } from './MapDropdown';

const options = buildings.map(entry => {
  const detail = entry.address ?? entry.building.name;
  return { id: entry.building.id, label: entry.infoTitle, detail: detail === entry.infoTitle ? undefined : detail };
});

export function BuildingChoice({ value, onChoose, fontsReady }: {
  value?: BuildingMap; onChoose: (building: BuildingMap) => void; fontsReady: boolean;
}) {
  return <MapDropdown label={value?.infoTitle ?? 'Выбрать здание'} value={value?.building.id} options={options} fontsReady={fontsReady}
    onSelect={id => { const selected = buildings.find(entry => entry.building.id === id); if (selected) onChoose(selected); }} />;
}
