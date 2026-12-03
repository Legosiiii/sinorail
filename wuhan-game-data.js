(() => {
  "use strict";

  const source = window.WUHAN_MAP_DATA;
  if (!source) throw new Error("缺少武汉行政区地图数据");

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

  const stationSource = window.WUHAN_STATIONS;
  if (!stationSource?.stations?.length) throw new Error("缺少武汉候选站数据");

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

  window.CITY_RUNTIME_DATA = {
    id: "wuhan",
    name: "武汉",
    saveKey: "sinorail-wuhan-save-v1",
    world: source.world,
    map: {
      source: source.source,
      bounds: source.bounds,
      projection: source.projection,
      backgroundColor: source.backgroundColor,
      waterColor: source.waterColor,
      coastLandColor: source.coastLandColor,
      hideCoastLandBorders: true,
      hideWaterBorders: true,
      districts,
      seaAreas: [],
      coastLandAreas: [],
      waterAreas: source.waterAreas || [],
      waterLabels: source.waterLabels || [],
      landIslands: source.landIslands || [],
      parks: [],
      roads: [],
      rivers: [],
      externalLabels: [
        { text: "孝感", lon: 113.951460, lat: 30.920754 },
        { text: "黄冈", lon: 114.867311, lat: 30.456506 },
        { text: "鄂州", lon: 114.889913, lat: 30.393813 },
        { text: "黄石", lon: 115.033571, lat: 30.203457 },
        { text: "咸宁", lon: 114.317208, lat: 29.843757 },
        { text: "仙桃", lon: 113.437029, lat: 30.330096 },
        { text: "天门", lon: 113.160520, lat: 30.666051 },
        { text: "荆州", lon: 112.235981, lat: 30.338662 },
        { text: "随州", lon: 113.376137, lat: 31.692161 }
      ],
      labels: []
    },
    candidates,
    candidateSource: stationSource.source,
    candidateMethod: stationSource.method,
    districtLabels,
    cityLabel: null,
    localLabels: [],
    populationDensity: {
      江岸: 14000,
      江汉: 19000,
      硚口: 15000,
      汉阳: 9000,
      武昌: 12000,
      青山: 7000,
      洪山: 4000,
      蔡甸: 520,
      江夏: 500,
      黄陂: 360,
      新洲: 350,
      东西湖: 1050,
      汉南: 420
    }
  };
})();
