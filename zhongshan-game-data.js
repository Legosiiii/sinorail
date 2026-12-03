(() => {
  "use strict";

  const source = window.ZHONGSHAN_MAP_DATA;
  if (!source) throw new Error("缺少中山市镇街地图数据");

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
  const stationSource = window.ZHONGSHAN_STATIONS;
  if (!stationSource?.stations?.length) throw new Error("缺少中山候选站数据");
  const districtLabels = source.districts.map((district) => ({
    text: district.name,
    lon: district.label[0],
    lat: district.label[1]
  }));

  window.CITY_RUNTIME_DATA = {
    id: "zhongshan",
    name: "中山",
    saveKey: "sinorail-zhongshan-save-v1",
    world: source.world,
    map: {
      source: source.source,
      bounds: source.bounds,
      projection: source.projection,
      maxVisibleAreaKm2: source.maxVisibleAreaKm2,
      initialCenter: source.initialCenter,
      initialNorth: source.initialNorth,
      lockPanToFullView: Boolean(source.lockPanToFullView),
      backgroundColor: source.backgroundColor,
      waterColor: source.waterColor,
      coastLandColor: source.coastLandColor,
      hideCoastLandBorders: true,
      hideWaterBorders: true,
      districts,
      seaAreas: [],
      coastLandAreas: source.coastLandAreas || [],
      waterAreas: source.waterAreas || [],
      waterLabels: source.waterLabels || [],
      landIslands: source.landIslands || [],
      parks: [],
      roads: [],
      rivers: [],
      externalLabels: source.externalLabels || [],
      labels: []
    },
    candidates: stationSource.stations.map((station) => ({
      ...station,
      isOpen: false,
      x: 0,
      y: 0
    })),
    candidateSource: stationSource.source,
    candidateMethod: stationSource.method,
    districtLabels,
    cityLabel: null,
    localLabels: [],
    populationDensity: Object.fromEntries(
      stationSource.stations.map((station) => [station.district, station.populationDensity])
    )
  };
})();
