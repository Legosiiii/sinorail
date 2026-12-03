(() => {
  "use strict";

  const source = window.QUANZHOU_MAP_DATA;
  if (!source) throw new Error("缺少泉州 OSM 地图数据");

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

  const districts = source.districts.flatMap((district) => {
    const areas = geometryAreas(district.geometry, {
      name: district.name,
      color: district.color,
      label: district.label
    });
    return areas.map((area, index) => ({
      ...area,
      label: index === 0 ? district.label : null
    }));
  });

  const waterAreas = source.waterAreas.flatMap((water) =>
    geometryAreas(water.geometry, {
      name: water.name,
      color: water.color
    })
  );

  const stationSource = window.QUANZHOU_STATIONS;
  if (!stationSource?.stations?.length) throw new Error("缺少泉州第一批镇街候选站数据");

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

  const map = {
    source: source.source,
    osmTimestamp: source.osmTimestamp,
    bounds: source.bounds,
    backgroundColor: source.backgroundColor,
    waterColor: source.waterColor,
    coastLandColor: source.coastLandColor,
    districts,
    seaAreas: source.seaAreas || [],
    coastLandAreas: source.coastLandAreas || [],
    waterAreas,
    landIslands: [],
    parks: [],
    roads: [],
    rivers: source.rivers || [],
    externalLabels: source.externalLabels,
    waterBodies: source.waterBodies || [],
    labels: []
  };

  window.CITY_RUNTIME_DATA = {
    id: "quanzhou",
    name: "泉州",
    saveKey: "quanzhou-pulse-save-v1",
    world: { width: 2300, height: 1600 },
    map,
    candidates,
    candidateSource: stationSource.source,
    candidateMethod: stationSource.method,
    districtLabels,
    cityLabel: { text: "泉州主城区", lon: 118.67583, lat: 24.87438 },
    localLabels: [
      ["晋江", 118.55, 24.90],
      ["洛阳江", 118.65, 25.05],
      ["西溪", 118.20, 24.77],
      ["泉州湾", 118.72, 24.82],
      ["山美水库", 118.425, 25.168],
      ["惠女水库", 118.665, 25.155],
      ["石壁水库", 118.245, 24.965],
      ["泗洲水库", 118.815, 25.182],
      ["龙门滩水库", 118.347, 25.493]
    ],
    populationDensity: {
      鲤城: 12600,
      丰泽: 7200,
      洛江: 1800,
      泉港: 1250,
      惠安: 1050,
      台商投资区: 1150,
      晋江: 3200,
      石狮: 4300,
      金门: 900,
      南安: 820,
      安溪: 520,
      永春: 360,
      德化: 280
    }
  };
})();
