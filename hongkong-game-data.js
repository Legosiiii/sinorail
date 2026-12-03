(() => {
  "use strict";

  const source = window.HONGKONG_MAP_DATA;
  if (!source) throw new Error("缺少香港 18 区地图数据");

  function geometryAreas(geometry, base = {}) {
    const polygons = geometry.type === "Polygon"
      ? [geometry.coordinates]
      : geometry.type === "MultiPolygon"
        ? geometry.coordinates
        : [];
    return polygons.map((polygon) => ({
      ...base,
      points: polygon[0],
      holes: polygon.slice(1)
    }));
  }

  const districts = source.districts.flatMap((district) =>
    geometryAreas(district.geometry, {
      name: district.name,
      color: district.color,
      label: district.label
    })
  );

  const stationSource = window.HONGKONG_STATIONS;
  if (!stationSource?.stations?.length) {
    throw new Error("缺少香港临时区中心候选站");
  }

  const candidates = stationSource.stations.map((station) => ({
    ...station,
    isOpen: false,
    x: 0,
    y: 0
  }));

  const districtLabels = source.districts.map((district) => ({
    text: district.name,
    lon: district.label[0],
    lat: district.label[1]
  }));

  const populationDensity = Object.fromEntries(
    candidates.map((station) => [station.district, station.populationDensity])
  );

  window.CITY_RUNTIME_DATA = {
    id: "hongkong",
    name: "香港",
    saveKey: "hongkong-pulse-save-v1",
    world: { width: 2000, height: 1080 },
    map: {
      source: source.source,
      bounds: source.bounds,
      maxVisibleAreaKm2: source.maxVisibleAreaKm2,
      initialCenter: source.initialCenter,
      initialNorth: source.initialNorth,
      lockPanToFullView: Boolean(source.lockPanToFullView),
      backgroundColor: source.backgroundColor,
      waterColor: source.waterColor,
      coastLandColor: source.coastLandColor,
      hideCoastLandBorders: true,
      districts,
      seaAreas: source.seaAreas || [],
      coastLandAreas: source.coastLandAreas || [],
      waterAreas: source.waterAreas || [],
      landIslands: [],
      parks: [],
      roads: [],
      rivers: [],
      externalLabels: source.externalLabels || [],
      labels: []
    },
    candidates,
    candidateSource: stationSource.source,
    candidateMethod: stationSource.method,
    districtLabels,
    cityLabel: null,
    localLabels: [
      ["维多利亚港", 114.165, 22.294],
      ["深圳湾", 113.92, 22.48],
      ["大鹏湾", 114.38, 22.55]
    ],
    populationDensity
  };
})();
