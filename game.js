(() => {
  "use strict";

  const CITY_RUNTIME = window.CITY_RUNTIME_DATA || null;
  const CITY_ID = CITY_RUNTIME?.id || "guangzhou";
  const CITY_THEME = window.CITY_THEME_DATA?.[CITY_ID];
  if (!CITY_THEME) throw new Error(`缺少城市主题配置：${CITY_ID}`);
  const WORLD = CITY_RUNTIME?.world || { width: 1200, height: 1600 };
  const REAL_SECONDS_PER_SIM_MINUTE = 60;
  const SAVE_KEY = CITY_RUNTIME?.saveKey || "zhujiang-pulse-save-v6";
  const SAVE_BACKUP_KEY = `${SAVE_KEY}-backup`;
  const MUSIC_SETTING_KEY = "zhujiang-pulse-music-enabled-v1";
  const MUSIC_MODE_SETTING_KEY = "zhujiang-pulse-music-mode-v1";
  const LINE_SUFFIX_SETTING_KEY = "zhujiang-pulse-auto-line-suffix-v1";
  const PASSENGER_MODEL_SETTING_KEY = "sinorail-passenger-model-v1";
  const DEPOT_SETTING_KEY = "sinorail-depot-mode-v1";
  const MACAU_UNLOCK_COST = 150_000_000;
  const IS_ZHUHAI_MACAU = CITY_ID === "zhuhai-macau";
  const MUSIC_VOLUME = 0.16;
  const MUSIC_TRACKS = CITY_THEME.musicTracks;
  const START_CASH = 80_000_000;
  const LINE_COST = 3_000_000;
  const MAX_WAITING = 6_000;
  const PASSENGER_BATCH_SIZE = 1;
  const MAX_TRAIN_LOAD_FACTOR = 1.1;
  const TERMINAL_MISTAKE_REVERSE_PROBABILITY = 0;
  const TRAIN_VISUAL_SCALE = 0.35;
  const TRAIN_LOAD_COLORS = [
    "#FFFFFF", "#FDE5E2", "#F9CAC5", "#F3A49E", "#EA7F78",
    "#DF5D58", "#CD3E3C", "#B3292C", "#91171C", "#690B11"
  ];
  const WHEEL_ZOOM_STEP = 1.068;
  const DAILY_DEMAND_FACTOR = 33_000;
  // Calibrated from 13,925,000 simulated daily rides to 4,656,700 real average rides.
  const DEMAND_GENERATION_SCALE = 0.25081;
  const DAILY_MULTIPLIER_SUM = 2_418.5;
  const DAILY_FLOW_RESET_MINUTE_OF_DAY = 2 * 60;
  const REVENUE_SCALE = 1;
  const FORMATIONS = [2, 3, 4, 5, 6, 7, 8];
  const LINE_SPEED_MIN = 60;
  const LINE_SPEED_MAX = 180;
  const DEFAULT_LINE_SPEED = 80;
  const MIN_LINE_HEADWAY = 1.5;
  const MAX_LINE_HEADWAY = 12;
  const DEFAULT_SERVICE_START = 6 * 60 + 30;
  const DEFAULT_SERVICE_END = 23 * 60;
  const DEFAULT_DAILY_RUNS = 20;
  const MAX_DAILY_RUNS = 300;
  const STATION_COST_ESCALATION = 1.008;
  const QUANZHOU_STATION_MODE_BOX = {
    north: 24.972310,
    west: 118.49295,
    east: 118.695329,
    south: 24.693129
  };
  const CONGESTION_THRESHOLDS = [50, 150, 320, 550, 850, 1_200, 1_700, 2_300, 3_150];
  const CONGESTION_COLORS = [
    "#FFFFFF", "#FBE9E7", "#F8D7D4", "#F4C0BC", "#EFA6A1",
    "#E98B85", "#E16E68", "#D44C47", "#BD2B28", "#8E0F12"
  ];
  const SPECIAL_EVENT_POPUP_MS = 10_000;
  const SPECIAL_EVENT_AUDIO_VOLUME = 0.20;
  const SPECIAL_EVENTS = {
    heavyRain: {
      id: "heavyRain",
      name: "短时强降水",
      durationHours: 3,
      demandMultiplier: 0.40,
      stationClosureRatio: 0.25,
      description: "短时强降水造成部分车站临时停运，城市轨道客流下降 60%。",
      chances: { guangzhou: 0.015, quanzhou: 0.004, wuhan: 0.0035, hongkong: 0.022, zhongshan: 0.034 }
    },
    musicFestival: {
      id: "musicFestival",
      name: "音乐节",
      durationHours: 4,
      demandMultiplier: 1,
      stationClosureRatio: 0,
      allowedHourStart: 17,
      allowedHourEnd: 22,
      description: "大型音乐节带来短时集中客流。",
      chances: { guangzhou: 0.06, quanzhou: 0.014, wuhan: 0.022, hongkong: 0.035, zhongshan: 0.012 }
    },
    marathon: {
      id: "marathon",
      name: "马拉松",
      durationHours: 6,
      demandMultiplier: 1,
      stationClosureRatio: 0,
      allowedHourStart: 5,
      allowedHourEnd: 5,
      description: "城市马拉松导致一座车站临时关闭。",
      chances: { guangzhou: 0.02, quanzhou: 0.012, wuhan: 0.035, hongkong: 0.05, zhongshan: 0.005 }
    },
    typhoon: {
      id: "typhoon",
      name: "台风",
      durationHours: 36,
      demandMultiplier: 0.45,
      stationClosureRatio: 0,
      suspendElevatedGroundStations: true,
      description: "台风导致部分线路全线停运，城市轨道总体客流下降 55%。",
      chances: { guangzhou: 0.023, quanzhou: 0.037, wuhan: 0.0005, hongkong: 0.035, zhongshan: 0.028 }
    }
  };
  const DISTRICT_POPULATION_DENSITY = CITY_RUNTIME.populationDensity || {};
  const PINYIN_COLLATOR = new Intl.Collator("zh-Hans-CN-u-co-pinyin", {
    sensitivity: "base",
    numeric: true
  });
  const displayText = (value) =>
    window.HK_LOCALE?.convertText ? window.HK_LOCALE.convertText(value) : value;
  const TRAIN_TYPES = {
    A: { label: "A型", carCapacity: 310, operatingFactor: 1.45 },
    B: { label: "B型", carCapacity: 240, operatingFactor: 1.00 },
    C: { label: "C型", carCapacity: 150, operatingFactor: 0.65 },
    F: { label: "F型", carCapacity: 280, operatingFactor: 1.65 },
    L: { label: "L型", carCapacity: 220, operatingFactor: 0.82 }
  };

  const OFFICIAL_LINE_COLORS = CITY_THEME.officialLineColors;
  const EXTRA_LINE_COLORS = CITY_THEME.extraLineColors;
  const EXTRA_COLOR_NAMES = CITY_THEME.extraColorNames;
  const LINE_COLORS = [...OFFICIAL_LINE_COLORS.map((item) => item.color), ...EXTRA_LINE_COLORS];
  const OFFICIAL_PALETTE_ROW_SIZES = CITY_THEME.officialPaletteRowSizes || [6, 6, 6];
  const EXTRA_PALETTE_ROW_SIZES = [10, 11, 10];

  const DISTRICT_GOVERNMENT_LABELS = CITY_RUNTIME.districtLabels || [];
  const CITY_GOVERNMENT_LABEL = CITY_RUNTIME.cityLabel;

  const DAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

  const MAP = CITY_RUNTIME.map;
  const MAP_EXTRA = window.CITY_MAP_EXTRAS?.[CITY_ID];
  if (MAP_EXTRA?.parks?.length) {
    MAP.parks = [...(MAP.parks || []), ...MAP_EXTRA.parks];
  }
  const LOCAL_MAP_LABELS = CITY_RUNTIME.localLabels || [];

  const CANDIDATES = CITY_RUNTIME?.candidates || [];
  if (!CANDIDATES.length) throw new Error(`城市 ${CITY_ID} 缺少候选站数据`);
  const EXCEL_STATION_DATA = CITY_RUNTIME?.stationAuditData || null;
  for (const candidate of CANDIDATES) {
    candidate.lon = Number(candidate.lon);
    candidate.lat = Number(candidate.lat);
    candidate.x = projectLon(candidate.lon);
    candidate.y = projectLat(candidate.lat);
    candidate.isOpen = Boolean(candidate.isOpen);
  }

  const canvas = document.getElementById("mapCanvas");
  const mainContext = canvas.getContext("2d", { alpha: false, desynchronized: true });
  let ctx = mainContext;
  const mapLayerCanvas = document.createElement("canvas");
  const mapLayerContext = mapLayerCanvas.getContext("2d", { alpha: false, desynchronized: true });
  const MAP_CACHE_MARGIN_CSS = 420;
  let mapLayerSignature = "";
  let mapLayerOriginX = 0;
  let mapLayerOriginY = 0;
  let mapLayerScale = 1;
  let mapLayerInteractionUntil = 0;
  let mapLayerLabelsSuppressed = false;
  const mapPathCache = new WeakMap();
  let cachedMapPathCount = 0;

  const dom = {
    cash: document.getElementById("cashMetric"),
    ridership: document.getElementById("ridershipMetric"),
    reputation: document.getElementById("reputationMetric"),
    day: document.getElementById("dayLabel"),
    clock: document.getElementById("clockLabel"),
    period: document.getElementById("periodLabel"),
    lineCount: document.getElementById("lineCount"),
    stationCount: document.getElementById("stationCount"),
    waitingCount: document.getElementById("waitingCount"),
    revenueToday: document.getElementById("revenueTodayMetric"),
    costToday: document.getElementById("costTodayMetric"),
    netToday: document.getElementById("netTodayMetric"),
    lineList: document.getElementById("lineList"),
    emptyLineCard: document.getElementById("emptyLineBtn"),
    detailPanel: document.getElementById("detailPanel"),
    detailTitle: document.getElementById("detailTitle"),
    detailContent: document.getElementById("detailContent"),
    pressureList: document.getElementById("pressureList"),
    pressureLabel: document.getElementById("pressureLabel"),
    stationFlowList: document.getElementById("stationFlowList"),
    inspectorPanel: document.querySelector(".inspector"),
    flowLabel: document.getElementById("flowLabel"),
    hint: document.getElementById("mapHint"),
    draftBar: document.getElementById("draftBar"),
    draftTitle: document.getElementById("draftTitle"),
    draftDescription: document.getElementById("draftDescription"),
    draftColors: document.getElementById("draftColors"),
    stationBrowser: document.getElementById("stationBrowser"),
    stationSearch: document.getElementById("stationSearchInput"),
    ignoreBuiltStations: document.getElementById("ignoreBuiltStations"),
    stationDistrictFilters: document.getElementById("stationDistrictFilters"),
    stationChoiceList: document.getElementById("stationChoiceList"),
    viewScaleLabel: document.getElementById("viewScaleLabel"),
    toastStack: document.getElementById("toastStack"),
    introModal: document.getElementById("introModal"),
    helpModal: document.getElementById("helpModal"),
    comingSoonModal: document.getElementById("comingSoonModal"),
    comingSoonTitle: document.getElementById("comingSoonTitle"),
    comingSoonOkBtn: document.getElementById("comingSoonOkBtn"),
    comingSoonEyebrow: document.getElementById("comingSoonEyebrow"),
    comingSoonText: document.getElementById("comingSoonText"),
    macauLockPanel: document.getElementById("macauLockPanel"),
    unlockMacauBtn: document.getElementById("unlockMacauBtn"),
    settingsModal: document.getElementById("settingsModal"),
    musicToggle: document.getElementById("musicToggle"),
    musicModeSelect: document.getElementById("musicModeSelect"),
    lineSuffixToggle: document.getElementById("lineSuffixToggle"),
    passengerModelSelect: document.getElementById("passengerModelSelect"),
    depotToggle: document.getElementById("depotToggle"),
    bgMusic: document.getElementById("bgMusic")
  };

  let view = {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    dpr: 1,
    minScale: 0.03,
    maxScale: 12,
    initialized: false
  };
  let pointer = {
    down: false,
    button: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
    panning: false
  };
  let renameTargetId = null;
  let lastFrame = performance.now();
  let lastUiRender = 0;
  let lastListRender = 0;
  let pressureListHovered = false;
  let stationFlowListHovered = false;
  let lastTopbarRender = 0;
  let lastCanvasRender = 0;
  let labelSuppressedUntil = 0;
  let lastSave = performance.now();
  let lastSaveFailureToast = 0;
  let simAccumulator = 0;
  let passengerAccumulator = 0;
  let started = false;
  let helpOpen = false;
  let comingSoonAction = null;
  let musicEnabled = localStorage.getItem(MUSIC_SETTING_KEY) !== "0";
  const savedMusicMode = localStorage.getItem(MUSIC_MODE_SETTING_KEY);
  let musicMode = savedMusicMode === "rotation" ||
    MUSIC_TRACKS.some((track) => track.id === savedMusicMode && track.available)
    ? savedMusicMode
    : "music1";
  let activeMusicTrackId = "";
  let autoAppendLineSuffix = localStorage.getItem(LINE_SUFFIX_SETTING_KEY) !== "0";
  let depotModeEnabled = false;
  localStorage.setItem(DEPOT_SETTING_KEY, "0");
  let depotSetupQueue = [];
  let depotMoveLineId = null;
  let depotPausedBeforeSetup = false;
  let passengerModelMode = localStorage.getItem(PASSENGER_MODEL_SETTING_KEY) === "performance"
    ? "performance"
    : "smooth";
  let musicGestureArmed = false;
  let hoverStationId = null;
  let hoverCandidateId = null;
  let stationBrowserDistrict = "全部";
  let stationBrowserManuallyClosed = false;
  let ignoreBuiltStations = false;
  let mouseWorld = { x: -1, y: -1 };
  let runtimeErrorRendered = false;
  let state = createInitialState();
  const passengerSystem = window.PassengerSystem.create({
    getState: () => state,
    candidates: CANDIDATES,
    stationById,
    lineById,
    stationLines,
    connectedStationIds,
    isLineInService,
    isStationSuspended,
    getDemandMultiplier,
    getPassengerModelMode: () => passengerModelMode,
    segmentMinutes,
    stationIsAhead,
    lineLoopAnchorId,
    virtualGroupMemberIds,
    lineColors: LINE_COLORS,
    constants: {
      MAX_WAITING,
      PASSENGER_BATCH_SIZE,
      MAX_TRAIN_LOAD_FACTOR,
      TERMINAL_MISTAKE_REVERSE_PROBABILITY,
      DEMAND_GENERATION_SCALE,
      DAILY_MULTIPLIER_SUM,
      REVENUE_SCALE
    }
  });
  const {
    timeOfDayMultiplier,
    stationWaitingPeople,
    trainPassengerCount,
    trainLoadPercent,
    trainLoadLevel,
    lineDirectionDestinations,
    passengerLineDirectionKey,
    stationWaitingDestinations,
    recordStationFlow,
    recordLineEntryRide,
    chooseRandomDestination,
    buildAdjacency,
    findRoute,
    createPassenger,
    generatePassengers,
    rerouteAllWaiting,
    completePassengerAtStation,
    boardTrainAtStation,
    processTrainArrival
  } = passengerSystem;
  let stationLineIndex = new Map();
  let stationByIdIndex = new Map();
  let lineByIdIndex = new Map();
  let builtCandidateIds = new Set();
  let lineRouteCache = new WeakMap();
  let frameAreaScale = NaN;
  let frameAreaValue = 0;
  let frameWorldBounds = null;
  let suspendedStationIdSet = new Set();
  let suspendedLineIdSet = new Set();
  let eventAudio = null;
  let eventAudioDucking = false;
  let volumeBeforeEventDuck = MUSIC_VOLUME;
  let specialEventPopupTimer = 0;
  let nodeOverlayLineId = null;
  const lineRenderPathCache = new Map();
  const textWidthCache = new Map();
  if (dom.bgMusic) dom.bgMusic.volume = MUSIC_VOLUME;
  const waterOverlayCache = new Map();
  const SELF_TEST = new URLSearchParams(window.location.search).get("selftest") === "1";
  const PREVIEW = new URLSearchParams(window.location.search).get("preview") === "1";

  function projectLon(lon) {
    return ((lon - MAP.bounds.west) / (MAP.bounds.east - MAP.bounds.west)) * WORLD.width;
  }

  function projectLat(lat) {
    if (MAP.projection === "web-mercator") {
      const mercator = (value) => Math.log(Math.tan(Math.PI / 4 + (value * Math.PI) / 360));
      const north = mercator(MAP.bounds.north);
      const south = mercator(MAP.bounds.south);
      return ((north - mercator(lat)) / (north - south)) * WORLD.height;
    }
    return ((MAP.bounds.north - lat) / (MAP.bounds.north - MAP.bounds.south)) * WORLD.height;
  }

  function projectPoint(point) {
    return { x: projectLon(point[0]), y: projectLat(point[1]) };
  }

  function roundedRectPath(x, y, width, height, radius) {
    const r = Math.max(0, Math.min(radius, Math.abs(width) / 2, Math.abs(height) / 2));
    const right = x + width;
    const bottom = y + height;
    ctx.moveTo(x + r, y);
    ctx.lineTo(right - r, y);
    ctx.quadraticCurveTo(right, y, right, y + r);
    ctx.lineTo(right, bottom - r);
    ctx.quadraticCurveTo(right, bottom, right - r, bottom);
    ctx.lineTo(x + r, bottom);
    ctx.quadraticCurveTo(x, bottom, x, bottom - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function measureTextCached(text, font = ctx.font) {
    const key = `${font}|${text}`;
    const cached = textWidthCache.get(key);
    if (cached != null) return cached;
    const width = ctx.measureText(text).width;
    if (textWidthCache.size > 4_000) textWidthCache.clear();
    textWidthCache.set(key, width);
    return width;
  }

  function renderRuntimeError(error) {
    console.error("游戏运行错误", error);
    if (runtimeErrorRendered) return;
    runtimeErrorRendered = true;
    let output = document.getElementById("runtime-error");
    if (!output) {
      output = document.createElement("pre");
      output.id = "runtime-error";
      document.body.appendChild(output);
    }
    output.textContent = `${error?.name || "Error"}: ${error?.message || String(error)}\n${error?.stack || ""}`;
    output.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;padding:14px;background:#fff4ef;color:#7d2d22;border:1px solid #d9a69d;border-radius:10px;white-space:pre-wrap";
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function realSecondsToGameMinutes(realSeconds, speed = state.speed) {
    return Math.max(0, Number(realSeconds) || 0) * (Number(speed) || 1) / REAL_SECONDS_PER_SIM_MINUTE;
  }

  function parseSpeedInput(value) {
    const text = String(value ?? "").trim();
    if (!/^\d+$/.test(text)) return null;
    const speed = Number(text);
    return Number.isInteger(speed) && speed >= 1 && speed <= 180 ? speed : null;
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function getLineDisplayName(line, index = state.lines.findIndex((item) => item.id === line.id) + 1) {
    return line.name || `线路 ${index}`;
  }

  function normalizeEditedLineName(value) {
    const name = String(value || "").trim();
    if (!name) return "";
    if (!autoAppendLineSuffix || name.endsWith("线")) return name;
    return /^\d+$/.test(name) ? `${name}号线` : `${name}线`;
  }

  function normalizeLineHeadway(value, fallback = 5) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return clamp(Math.round(number * 2) / 2, MIN_LINE_HEADWAY, MAX_LINE_HEADWAY);
  }

  function schedulePeriodFor(minutes) {
    const minuteOfDay = ((Number(minutes) % 1440) + 1440) % 1440;
    if (
      (minuteOfDay >= 7 * 60 + 30 && minuteOfDay < 9 * 60 + 30) ||
      (minuteOfDay >= 16 * 60 + 30 && minuteOfDay < 19 * 60)
    ) return "peak";
    if (
      (minuteOfDay >= 7 * 60 && minuteOfDay < 7 * 60 + 30) ||
      (minuteOfDay >= 9 * 60 + 30 && minuteOfDay < 16 * 60 + 30) ||
      (minuteOfDay >= 19 * 60 && minuteOfDay < 20 * 60 + 30)
    ) return "offPeak";
    return "low";
  }

  function schedulePeriodLabel(period) {
    return period === "peak" ? "高峰" : period === "offPeak" ? "平峰" : "低峰";
  }

  function ensureLineSchedule(line) {
    if (!line) return;
    const base = normalizeLineHeadway(line.interval || 5);
    line.schedule = {
      peak: normalizeLineHeadway(line.schedule?.peak, Math.min(3, base)),
      offPeak: normalizeLineHeadway(line.schedule?.offPeak, base),
      low: normalizeLineHeadway(line.schedule?.low, Math.max(8, base)),
    };
  }

  function effectiveLineHeadway(line, minutes = state.clockMinutes) {
    ensureLineSchedule(line);
    return normalizeLineHeadway(line.schedule[schedulePeriodFor(minutes)], line.interval || 5);
  }

  function createInitialState() {
    return {
      version: 1,
      cash: START_CASH,
      dayIndex: 0,
      dayNumber: 0,
      lastFlowResetDay: 0,
      clockMinutes: 6 * 60 + 30,
      speed: 4,
      paused: false,
      tool: "select",
      reputation: 78,
      stations: [],
      lines: [],
      selected: null,
      nextStationId: 1,
      nextLineId: 1,
      genericCounter: 1,
      totalRides: 0,
      totalTransfers: 0,
      ridershipToday: 0,
      transfersToday: 0,
      revenueToday: 0,
      costToday: 0,
      specialEvent: null,
      suspendedStationIds: [],
      suspendedLineIds: [],
      macauUnlocked: false,
      draft: null
    };
  }

  function readSavedState() {
    for (const key of [SAVE_KEY, SAVE_BACKUP_KEY]) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const loaded = JSON.parse(raw);
        if (loaded?.version === 1 && Array.isArray(loaded.stations) && Array.isArray(loaded.lines)) {
          return loaded;
        }
      } catch (error) {
        console.warn(`存档槽 ${key} 读取失败`, error);
      }
    }
    return null;
  }

  function loadState() {
    try {
      const loaded = readSavedState();
      if (!loaded) return false;

      const base = createInitialState();
      state = {
        ...base,
        ...loaded,
        specialEvent: loaded.specialEvent && Number(loaded.specialEvent.remainingMinutes) > 0
          ? {
              ...loaded.specialEvent,
              remainingMinutes: Number(loaded.specialEvent.remainingMinutes)
            }
          : null,
        suspendedStationIds: Array.isArray(loaded.suspendedStationIds)
          ? loaded.suspendedStationIds
          : [],
        suspendedLineIds: Array.isArray(loaded.suspendedLineIds)
          ? loaded.suspendedLineIds
          : [],
        lines: loaded.lines.map((line) => ({
          ...line,
          name: typeof line.name === "string" ? line.name : "",
          stations: Array.isArray(line.stations) ? line.stations : [],
          cars: FORMATIONS.includes(Number(line.cars)) ? Number(line.cars) : 6,
          trainType: normalizeTrainType(line.trainType),
          speedKmh: normalizeLineSpeed(line.speedKmh),
          isLoop: Boolean(line.isLoop),
          serviceStart: normalizeServiceTime(line.serviceStart, DEFAULT_SERVICE_START),
          serviceEnd: normalizeServiceTime(line.serviceEnd, DEFAULT_SERVICE_END),
          dailyRuns: normalizeDailyRuns(line.dailyRuns, Boolean(line.isLoop)),
          trains: [],
          ridesToday: Number(line.ridesToday) || 0,
          revenueToday: Number(line.revenueToday) || 0
        })),
        stations: loaded.stations.map((station) => {
          const candidate =
            CANDIDATES.find((item) => item.id === station.candidateId) ||
            CANDIDATES.find((item) => item.name === station.name);
          return {
            ...station,
            candidateId: candidate?.id || station.candidateId,
            transferGroup: candidate?.transferGroup ?? station.transferGroup ?? null,
            region: candidate?.region || station.region || null,
            lon: candidate?.lon ?? station.lon,
            lat: candidate?.lat ?? station.lat,
            x: candidate?.x ?? station.x,
            y: candidate?.y ?? station.y,
            waiting: Array.isArray(station.waiting) ? station.waiting : [],
            entryToday: Number(station.entryToday) || 0,
            exitToday: Number(station.exitToday) || 0,
            flowToday: Number(station.flowToday) || 0,
            weekendDemandMultiplier:
              Number(candidate?.weekendDemandMultiplier) ||
              Number(station.weekendDemandMultiplier) ||
              1,
            timeDemandProfile:
              candidate?.timeDemandProfile ||
              station.timeDemandProfile ||
              null,
            dailyDemand:
              Number(candidate?.dailyDemand) ||
              Number(station.dailyDemand) ||
              Math.round(DAILY_DEMAND_FACTOR * Math.pow(Number(station.demand) || 1.2, 2))
          };
        }),
        draft: null,
        selected: null
      };
      state.speed = clamp(Number(state.speed) || 4, 1, 180);
      state.dayNumber = Number.isFinite(Number(state.dayNumber)) ? Math.max(0, Math.floor(Number(state.dayNumber))) : 0;
      state.lastFlowResetDay = Number.isFinite(Number(state.lastFlowResetDay))
        ? Math.max(0, Math.floor(Number(state.lastFlowResetDay)))
        : state.dayNumber;
      for (const line of state.lines) {
        ensureLineSchedule(line);
        line.interval = effectiveLineHeadway(line);
      }
      state.paused = false;
      rebuildNetwork();
      rerouteAllWaiting();
      return true;
    } catch (error) {
      console.warn("存档读取失败", error);
      return false;
    }
  }

  function saveState() {
    try {
      const serializable = {
        ...state,
        lines: state.lines.map(({ trains, ...line }) => line),
        stations: state.stations.map(({ waiting, ...station }) => station),
        draft: null,
        selected: null
      };
      const serialized = JSON.stringify(serializable);
      const previous = localStorage.getItem(SAVE_KEY);
      localStorage.setItem(SAVE_KEY, serialized);
      if (previous && previous !== serialized) {
        try {
          localStorage.setItem(SAVE_BACKUP_KEY, previous);
        } catch (backupError) {
          console.warn("备用存档写入失败", backupError);
        }
      }
      lastSave = performance.now();
    } catch (error) {
      console.error("存档失败", error);
      if (performance.now() - lastSaveFailureToast > 5000) {
        lastSaveFailureToast = performance.now();
        toast("存档失败：浏览器存储空间不足，请清理旧存档后重试", true);
      }
    }
  }

  function formatMoney(value) {
    const wan = Math.round(value / 10_000);
    return `¥ ${wan.toLocaleString("zh-CN")}万`;
  }

  function formatCompact(value) {
    if (value >= 10_000) return `${(value / 10_000).toFixed(1)}万`;
    return Math.round(value).toLocaleString("zh-CN");
  }

  function minutesToTime(value) {
    const normalized = ((Math.round(Number(value) || 0) % 1440) + 1440) % 1440;
    return `${String(Math.floor(normalized / 60)).padStart(2, "0")}:${String(normalized % 60).padStart(2, "0")}`;
  }

  function timeValueToMinutes(value, fallback) {
    const match = String(value || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return fallback;
    return Math.max(0, Math.min(1439, Number(match[1]) * 60 + Number(match[2])));
  }

  function normalizeServiceTime(value, fallback) {
    if (typeof value === "string" && value.includes(":")) return timeValueToMinutes(value, fallback);
    const number = Number(value);
    return Number.isFinite(number) ? clamp(Math.round(number), 0, 1439) : fallback;
  }

  function isLineInService(line, minutes = state.clockMinutes) {
    if (!line || line.active === false || suspendedLineIdSet.has(line.id)) return false;
    const start = normalizeServiceTime(line.serviceStart, DEFAULT_SERVICE_START);
    const end = normalizeServiceTime(line.serviceEnd, DEFAULT_SERVICE_END);
    if (start === end) return true;
    if (start < end) return minutes >= start && minutes < end;
    return minutes >= start || minutes < end;
  }

  function stationById(id) {
    const cached = stationByIdIndex.get(id);
    if (cached) return cached;
    const station = state.stations.find((item) => item.id === id) || null;
    if (station) stationByIdIndex.set(id, station);
    return station;
  }

  function lineById(id) {
    const cached = lineByIdIndex.get(id);
    if (cached) return cached;
    const line = state.lines.find((item) => item.id === id) || null;
    if (line) lineByIdIndex.set(id, line);
    return line;
  }

  function stationLines(stationId) {
    return stationLineIndex.get(stationId) || [];
  }

  function virtualGroupMemberIds(stationId) {
    const station = stationById(stationId);
    if (!station?.transferGroup) return [stationId];
    return state.stations
      .filter((item) => item.transferGroup === station.transferGroup)
      .map((item) => item.id);
  }

  function connectedStationIds(minutes = state.clockMinutes) {
    const ids = new Set();
    for (const line of state.lines) {
      if (!isLineInService(line, minutes) || line.stations.length < 2) continue;
      for (const stationId of line.stations) {
        if (!isStationSuspended(stationId)) ids.add(stationId);
      }
    }
    return ids;
  }

  function isStationSuspended(stationId) {
    return suspendedStationIdSet.has(stationId);
  }

  const MACAU_DISTRICT_NAMES = new Set([
    "花地玛", "花王堂", "望德堂", "大堂", "风顺堂",
    "嘉模堂", "圣方济各", "路凼填海区",
  ]);
  const CROSS_BORDER_CONNECTORS = new Set(["横琴", "珠海站站"]);

  function isMacauLocked() {
    return IS_ZHUHAI_MACAU && !state.macauUnlocked;
  }

  function candidateRegion(candidate) {
    if (!IS_ZHUHAI_MACAU || !candidate) return null;
    return candidate.region || (MACAU_DISTRICT_NAMES.has(candidate.district) ? "macau" : "zhuhai");
  }

  function stationRegion(station) {
    if (!station) return null;
    const candidate = CANDIDATES.find((item) => item.id === station.candidateId);
    return station.region || candidateRegion(candidate);
  }

  function isMacauCandidateHidden(candidate) {
    return isMacauLocked() && candidateRegion(candidate) === "macau";
  }

  function isMacauStationHidden(station) {
    return isMacauLocked() && stationRegion(station) === "macau";
  }

  function isAllowedCrossRegionConnection(firstStation, secondStation) {
    const firstRegion = stationRegion(firstStation);
    const secondRegion = stationRegion(secondStation);
    if (!firstRegion || !secondRegion || firstRegion === secondRegion) return true;
    return CROSS_BORDER_CONNECTORS.has(firstStation.name) &&
      CROSS_BORDER_CONNECTORS.has(secondStation.name) &&
      firstStation.name !== secondStation.name;
  }

  function specialEventElapsedMinutes() {
    const event = state.specialEvent;
    if (!event) return 0;
    return event.durationHours * 60 - Math.max(0, event.remainingMinutes);
  }

  function getDemandMultiplier(stationId = null) {
    const event = state.specialEvent;
    const station = stationById(stationId);
    const weekendMultiplier = CITY_ID === "nanchang" && (state.dayIndex === 5 || state.dayIndex === 6)
      ? Number(station?.weekendDemandMultiplier) || 1
      : 1;
    if (!event) return weekendMultiplier;
    if (event.id === "musicFestival") {
      const elapsed = specialEventElapsedMinutes();
      const eventMultiplier = event.targetStationId === stationId && elapsed >= 120 && elapsed < 240
        ? 1.70
        : 1;
      return weekendMultiplier * eventMultiplier;
    }
    if (event.id === "marathon") {
      const elapsed = specialEventElapsedMinutes();
      const eventMultiplier = event.targetStationId === stationId && elapsed >= 240 && elapsed < 360
        ? 1.20
        : 1;
      return weekendMultiplier * eventMultiplier;
    }
    return weekendMultiplier * (event.demandMultiplier ?? 1);
  }

  function getStationExitMultiplier(stationId) {
    const event = state.specialEvent;
    if (
      event?.id === "musicFestival" &&
      event.targetStationId === stationId &&
      specialEventElapsedMinutes() < 120
    ) {
      return 1.70;
    }
    return 1;
  }

  function syncSuspendedStationSet() {
    suspendedStationIdSet = new Set(state.suspendedStationIds || []);
    suspendedLineIdSet = new Set(state.suspendedLineIds || []);
  }

  function elevatedGroundStationIdsForEvent() {
    // Future station data can add structureType="elevated" or "ground".
    return state.stations
      .filter((station) => station.structureType === "elevated" || station.structureType === "ground")
      .map((station) => station.id);
  }

  function periodName(minutes) {
    const hour = (minutes / 60) % 24;
    if (hour < 6) return "深夜";
    if (hour < 9) return "早高峰";
    if (hour < 12) return "上午";
    if (hour < 14) return "午间";
    if (hour < 17) return "下午";
    if (hour < 20) return "晚高峰";
    return "夜间";
  }

  function congestionLevel(waiting) {
    const index = CONGESTION_THRESHOLDS.findIndex((threshold) => waiting < threshold);
    return index === -1 ? 10 : index + 1;
  }

  function congestionColor(level) {
    return CONGESTION_COLORS[clamp(Math.round(level), 1, 10) - 1];
  }

  function congestionLabel(level) {
    if (level <= 2) return "畅通";
    if (level <= 4) return "平稳";
    if (level <= 6) return "拥挤";
    if (level <= 8) return "严重拥堵";
    return "极度拥堵";
  }

  function segmentWorldPoints(line, stationA, stationB) {
    if (!line?.nodes?.length || !stationA || !stationB) {
      return stationA && stationB
        ? [{ x: stationA.x, y: stationA.y }, { x: stationB.x, y: stationB.y }]
        : [];
    }
    const count = line.stations.length;
    const fromIndex = line.stations.indexOf(stationA.id);
    const toIndex = line.stations.indexOf(stationB.id);
    if (fromIndex < 0 || toIndex < 0) {
      return [{ x: stationA.x, y: stationA.y }, { x: stationB.x, y: stationB.y }];
    }
    const forward = (fromIndex + 1) % count === toIndex;
    const segmentIndex = forward ? fromIndex : toIndex;
    const nodes = line.nodes
      .filter((node) => node.afterIndex === segmentIndex)
      .sort((left, right) => (left.order || 0) - (right.order || 0))
      .map((node) => ({ x: node.x, y: node.y }));
    if (!forward) nodes.reverse();
    return [
      { x: stationA.x, y: stationA.y },
      ...nodes,
      { x: stationB.x, y: stationB.y },
    ];
  }

  function polylineLength(points) {
    let total = 0;
    for (let index = 1; index < points.length; index += 1) {
      total += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
    }
    return total;
  }

  function samplePolyline(points, progress) {
    if (!points.length) return null;
    if (points.length === 1) return { ...points[0], angle: 0 };
    const target = clamp(progress, 0, 1) * polylineLength(points);
    let traversed = 0;
    for (let index = 1; index < points.length; index += 1) {
      const start = points[index - 1];
      const end = points[index];
      const distance = Math.hypot(end.x - start.x, end.y - start.y);
      if (traversed + distance >= target || index === points.length - 1) {
        const ratio = distance > 0 ? clamp((target - traversed) / distance, 0, 1) : 1;
        return {
          x: start.x + (end.x - start.x) * ratio,
          y: start.y + (end.y - start.y) * ratio,
          angle: Math.atan2(end.y - start.y, end.x - start.x),
        };
      }
      traversed += distance;
    }
    const last = points[points.length - 1];
    return { ...last, angle: 0 };
  }

  function depotWorldPoint(line) {
    if (!line?.depot || line.stations.length < 2) return null;
    const stationA = stationById(line.stations[line.depot.afterIndex]);
    const stationB = stationById(line.stations[(line.depot.afterIndex + 1) % line.stations.length]);
    if (!stationA || !stationB) return null;
    return samplePolyline(segmentWorldPoints(line, stationA, stationB), 0.5);
  }

  function forwardSegmentIndex(line, currentStation, nextStation) {
    if (!line || !currentStation || !nextStation) return -1;
    const currentIndex = line.stations.indexOf(currentStation.id);
    if (currentIndex < 0) return -1;
    if (line.stations[(currentIndex + 1) % line.stations.length] === nextStation.id) {
      return currentIndex;
    }
    const nextIndex = line.stations.indexOf(nextStation.id);
    return nextIndex >= 0 ? nextIndex : -1;
  }

  function hitTestDepot(x, y, tolerance) {
    if (!depotModeEnabled) return null;
    for (const line of [...state.lines].reverse()) {
      const point = depotWorldPoint(line);
      if (point && Math.hypot(point.x - x, point.y - y) <= tolerance) {
        return { line, point };
      }
    }
    return null;
  }

  function hitTestLineSegment(x, y, tolerance, allowedLineId = null) {
    for (const line of [...state.lines].reverse()) {
      if (allowedLineId && line.id !== allowedLineId) continue;
      const segmentCount = line.isLoop ? line.stations.length : line.stations.length - 1;
      for (let index = 0; index < segmentCount; index += 1) {
        const a = stationById(line.stations[index]);
        const b = stationById(line.stations[(index + 1) % line.stations.length]);
        if (!a || !b) continue;
        if (distanceToSegment(x, y, a, b) <= tolerance) {
          return { line, index };
        }
      }
    }
    return null;
  }

  function requestDepotForLines(lineIds) {
    if (!depotModeEnabled || !lineIds.length) return;
    depotPausedBeforeSetup = state.paused;
    state.paused = true;
    depotSetupQueue = [...new Set([...depotSetupQueue, ...lineIds])];
    state.selected = { type: "line", id: depotSetupQueue[0] };
    setTool("select");
    renderAll();
    toast("车库功能已开启，请点击高亮线路中的一个区间设置车库", true);
  }

  function setDepotModeEnabled(enabled) {
    if (enabled) {
      depotModeEnabled = false;
      localStorage.setItem(DEPOT_SETTING_KEY, "0");
      if (dom.depotToggle) dom.depotToggle.checked = false;
      showGameNotice("车库", "车库功能修复中", "功能维护", "已知晓");
      return;
    }
    depotModeEnabled = false;
    localStorage.setItem(DEPOT_SETTING_KEY, depotModeEnabled ? "1" : "0");
    if (!depotModeEnabled) {
      depotSetupQueue = [];
      depotMoveLineId = null;
      state.paused = depotPausedBeforeSetup;
      renderAll();
      return;
    }
    const missing = state.lines
      .filter((line) => line.stations.length >= 2 && !line.depot)
      .map((line) => line.id);
    if (missing.length) requestDepotForLines(missing);
  }

  function completeDepotPlacement(line, segmentIndex) {
    line.depot = {
      afterIndex: segmentIndex,
      position: 0.5
    };
    depotSetupQueue = depotSetupQueue.filter((lineId) => lineId !== line.id);
    depotMoveLineId = null;
    if (depotSetupQueue.length) {
      state.selected = { type: "line", id: depotSetupQueue[0] };
      toast("车库已设置，请继续为下一条线路选择区间", true);
    } else {
      state.paused = depotPausedBeforeSetup;
      depotPausedBeforeSetup = false;
      toast("所有线路均已设置车库，可以继续运营");
    }
    rebuildNetwork();
    renderAll();
    saveState();
  }

  function segmentMinutes(stationA, stationB, line = null) {
    const points = segmentWorldPoints(line, stationA, stationB);
    const distance = points.length >= 2 ? polylineLength(points) : Math.hypot(stationA.x - stationB.x, stationA.y - stationB.y);
    const speed = normalizeLineSpeed(line?.speedKmh);
    const distanceMinutes = distance / 82;
    return clamp((distanceMinutes + 0.18) * (DEFAULT_LINE_SPEED / speed) + 0.14, 0.45, 4.5);
  }

  function getLineCycle(line) {
    if (!line || line.stations.length < 2) return [];
    if (line.isLoop && line.stations.length >= 3) return [...line.stations];
    if (line.stations.length === 2) return [...line.stations];
    return [...line.stations, ...line.stations.slice(1, -1).reverse()];
  }

  function buildCycleTimeline(line) {
    const cycle = getLineCycle(line);
    const steps = [];
    let total = 0;
    for (let index = 0; index < cycle.length; index += 1) {
      const a = stationById(cycle[index]);
      const b = stationById(cycle[(index + 1) % cycle.length]);
      if (!a || !b) continue;
      const travel = segmentMinutes(a, b, line);
      steps.push({ cycleIndex: index, start: total, travel });
      total += travel + 0.42;
    }
    return { cycle, steps, total, travelTotal: steps.reduce((sum, step) => sum + step.travel, 0) };
  }

  function getCycleDuration(line) {
    return buildCycleTimeline(line).total;
  }

  function trainPositionAtOffset(line, offset, duration, timeline) {
    if (!timeline.steps.length || duration <= 0) return { cycleIndex: 0, progress: 0 };
    const fraction = ((offset % duration) + duration) % duration / duration;
    let remaining = fraction * timeline.travelTotal;
    for (const step of timeline.steps) {
      if (remaining <= step.travel) {
        return {
          cycleIndex: step.cycleIndex,
          progress: clamp(remaining / Math.max(0.001, step.travel), 0, 1)
        };
      }
      remaining -= step.travel;
    }
    return { cycleIndex: timeline.steps[timeline.steps.length - 1].cycleIndex, progress: 1 };
  }

  function normalizeDailyRuns(value, isLoop = false) {
    let runs = clamp(Math.round(Number(value) || DEFAULT_DAILY_RUNS), 2, MAX_DAILY_RUNS);
    if (isLoop && runs % 2 !== 0) runs = Math.min(MAX_DAILY_RUNS, runs + 1);
    return runs;
  }

  function sortedStationIdsByName(ids) {
    return [...ids].sort((left, right) => {
      const leftName = stationById(left)?.name || "";
      const rightName = stationById(right)?.name || "";
      return PINYIN_COLLATOR.compare(leftName, rightName);
    });
  }

  function lineLoopAnchorId(line) {
    return sortedStationIdsByName(line?.stations || [])[0] || null;
  }

  function earlierTerminalId(line) {
    if (!line || line.stations.length < 2) return null;
    return sortedStationIdsByName([line.stations[0], line.stations[line.stations.length - 1]])[0];
  }

  function serviceDayKeyFor(line, minutes = state.clockMinutes, day = state.dayNumber) {
    const start = normalizeServiceTime(line.serviceStart, DEFAULT_SERVICE_START);
    return minutes < start ? day - 1 : day;
  }

  function serviceElapsedMinutes(line, minutes = state.clockMinutes) {
    const start = normalizeServiceTime(line.serviceStart, DEFAULT_SERVICE_START);
    return minutes >= start ? minutes - start : 1440 - start + minutes;
  }

  function trainRoute(line, train) {
    if (!line || line.stations.length < 2) return [];
    const routeSignature = `${line.isLoop ? 1 : 0}|${line.stations.join(",")}`;
    const instanceRouteKey = `${routeSignature}|${train?.direction < 0 ? "reverse" : "forward"}`;
    if (train?._routeKey === instanceRouteKey && train._route) return train._route;
    let routes = lineRouteCache.get(line);
    if (!routes || routes.signature !== routeSignature) {
      const forward = [...line.stations];
      let clockwise = forward;
      if (line.isLoop) {
        const anchorId = lineLoopAnchorId(line);
        const anchorIndex = line.stations.indexOf(anchorId);
        if (anchorIndex >= 0) {
          clockwise = [
            ...line.stations.slice(anchorIndex),
            ...line.stations.slice(0, anchorIndex)
          ];
        }
      }
      routes = {
        signature: routeSignature,
        forward: line.isLoop ? clockwise : forward,
        reverse: line.isLoop
          ? [clockwise[0], ...clockwise.slice(1).reverse()]
          : [...forward].reverse()
      };
      lineRouteCache.set(line, routes);
    }
    const route = train.direction < 0 ? routes.reverse : routes.forward;
    if (train) {
      train._route = route;
      train._routeKey = instanceRouteKey;
    }
    return route;
  }

  function scheduledDepartureLimits(line) {
    const runs = normalizeDailyRuns(line.dailyRuns, line.isLoop);
    const eachDirection = Math.floor(runs / 2);
    if (line.isLoop) {
      return { forward: eachDirection, reverse: eachDirection, pairs: eachDirection, extra: 0 };
    }
    const extraDirection = runs % 2 && earlierTerminalId(line) === line.stations[0] ? "forward" : "reverse";
    return {
      forward: eachDirection + (extraDirection === "forward" ? 1 : 0),
      reverse: eachDirection + (extraDirection === "reverse" ? 1 : 0),
      pairs: eachDirection,
      extra: runs % 2,
      extraDirection
    };
  }

  function dispatchScheduledTrain(line, direction, dispatchSlot) {
    const stationId = line.isLoop
      ? lineLoopAnchorId(line)
      : direction > 0
        ? line.stations[0]
        : line.stations[line.stations.length - 1];
    if (!stationId) return;
    const type = normalizeTrainType(line.trainType);
    const cars = FORMATIONS.includes(Number(line.cars)) ? Number(line.cars) : 6;
    let initialCycleIndex = 0;
    let initialProgress = 0;
    const spawnAtDepot = depotModeEnabled && Boolean(line.depot);
    if (spawnAtDepot) {
      const segmentIndex = clamp(
        Number(line.depot.afterIndex) || 0,
        0,
        line.stations.length - 1,
      );
      const spawnStationId = direction > 0
        ? line.stations[segmentIndex]
        : line.stations[(segmentIndex + 1) % line.stations.length];
      const route = trainRoute(line, { direction });
      initialCycleIndex = Math.max(0, route.indexOf(spawnStationId));
      initialProgress = 0.5;
    }
    const train = {
      id: `${line.id}-train-${line.nextTrainSerial++}`,
      cycleIndex: initialCycleIndex,
      progress: initialProgress,
      dwell: 0,
      direction,
      dispatchSlot,
      dispatchGeneration: line.dispatchGeneration || 0,
      retiring: false,
      departedFromDepot: spawnAtDepot,
      passengers: [],
      capacity: TRAIN_TYPES[type].carCapacity * cars
    };
    line.trains.push(train);
    if (spawnAtDepot && !line.depotFirstTrainId) line.depotFirstTrainId = train.id;
    const startingStation = stationById(stationId);
    if (startingStation && !spawnAtDepot) boardTrainAtStation(line, train, startingStation);
    if (direction > 0) line.forwardDispatched += 1;
    else line.reverseDispatched += 1;
  }

  function resetLineScheduleState(line) {
    ensureLineSchedule(line);
    line.trains = [];
    line.nextTrainSerial = 1;
    line.serviceDayKey = serviceDayKeyFor(line);
    line.serviceElapsedBase = isLineInService(line) ? serviceElapsedMinutes(line) : 0;
    line.dispatchEpochStartElapsed = line.serviceElapsedBase;
    line.dispatchSlot = 0;
    line.dispatchGeneration = 0;
    line.forwardDispatched = 0;
    line.reverseDispatched = 0;
    line.extraDispatched = false;
    line.dispatchClosed = false;
    line.activeInterval = effectiveLineHeadway(line);
    line.interval = line.activeInterval;
    line.scheduleHeadway = line.activeInterval;
    line.depotMeetingArmed = false;
    line.depotMeetingSeen = false;
    line.depotFirstTrainId = null;
  }

  function dispatchDueLineDepartures(line) {
    if (!line || line.active === false || line.dispatchClosed || !isLineInService(line)) return;
    const interval = normalizeLineHeadway(line.activeInterval || effectiveLineHeadway(line));
    const elapsed = Math.max(
      0,
      serviceElapsedMinutes(line) - (line.dispatchEpochStartElapsed || 0),
    );
    if (depotModeEnabled && line.depot) {
      const duePairs = Math.floor(elapsed / interval) + 1;
      while (line.dispatchSlot < duePairs && !line.dispatchClosed) {
        dispatchScheduledTrain(line, 1, line.dispatchSlot);
        line.dispatchSlot += 1;
      }
      return;
    }
    const duePairs = Math.floor(elapsed / interval) + 1;

    while (line.dispatchSlot < duePairs) {
      dispatchScheduledTrain(line, 1, line.dispatchSlot);
      dispatchScheduledTrain(line, -1, line.dispatchSlot);
      line.dispatchSlot += 1;
    }
  }

  function beginNextScheduleEpoch(line, interval = effectiveLineHeadway(line)) {
    if (!line || !isLineInService(line)) return false;
    for (const train of line.trains) train.retiring = true;
    line.dispatchGeneration = (line.dispatchGeneration || 0) + 1;
    line.activeInterval = normalizeLineHeadway(interval);
    line.interval = line.activeInterval;
    line.scheduleHeadway = line.activeInterval;
    line.dispatchEpochStartElapsed = serviceElapsedMinutes(line);
    line.serviceElapsedBase = line.dispatchEpochStartElapsed;
    line.dispatchSlot = 0;
    line.forwardDispatched = 0;
    line.reverseDispatched = 0;
    line.extraDispatched = false;
    line.dispatchClosed = false;
    dispatchDueLineDepartures(line);
    return true;
  }

  function rebuildTrains(line) {
    if (!line) return;
    lineRouteCache.delete(line);
    line.trains = [];
    line.cars = FORMATIONS.includes(Number(line.cars)) ? Number(line.cars) : 6;
    line.trainType = normalizeTrainType(line.trainType);
    line.speedKmh = normalizeLineSpeed(line.speedKmh);
    line.dailyRuns = normalizeDailyRuns(line.dailyRuns, line.isLoop);
    ensureLineSchedule(line);
    line.interval = effectiveLineHeadway(line);
    line.scheduleHeadway = line.interval;
    line.cycleDuration = getCycleDuration(line);
    resetLineScheduleState(line);
    if (line.active !== false && line.stations.length >= 2) dispatchDueLineDepartures(line);
  }

  function rebuildNetwork() {
    rebuildEntityIndexes();
    lineRouteCache = new WeakMap();
    for (const line of state.lines) rebuildTrains(line);
    rebuildStationLineIndex();
    rebuildLineRenderPathCache();
  }

  function rebuildEntityIndexes() {
    stationByIdIndex = new Map(state.stations.map((station) => [station.id, station]));
    lineByIdIndex = new Map(state.lines.map((line) => [line.id, line]));
    builtCandidateIds = new Set(
      state.stations
        .map((station) => station.candidateId)
        .filter(Boolean),
    );
    syncSuspendedStationSet();
  }

  function rebuildStationLineIndex() {
    stationLineIndex = new Map();
    for (const line of state.lines) {
      for (const stationId of line.stations) {
        if (!stationLineIndex.has(stationId)) stationLineIndex.set(stationId, []);
        stationLineIndex.get(stationId).push(line);
      }
    }
  }

  function stationIsAhead(line, currentCycleIndex, targetStationId, train = null) {
    const cycle = train ? trainRoute(line, train) : getLineCycle(line);
    if (cycle.length < 2) return false;
    const stepLimit = line.isLoop ? cycle.length : cycle.length - currentCycleIndex - 1;
    for (let step = 1; step < stepLimit + 1; step += 1) {
      const index = line.isLoop
        ? (currentCycleIndex + step) % cycle.length
        : currentCycleIndex + step;
      if (cycle[index] === targetStationId) return true;
    }
    return false;
  }

  function stationCostFor(candidate) {
    const demand = Number(candidate?.demand) || 1;
    const baseCost = Math.max(500_000, Math.round(850_000 * Math.pow(demand, 1.85)));
    return Math.round(baseCost * Math.pow(STATION_COST_ESCALATION, state.stations.length));
  }

  function normalizeTrainType(type) {
    return TRAIN_TYPES[type] ? type : "B";
  }

  function normalizeHexColor(value) {
    const match = String(value || "").trim().replace(/^#/, "").match(/^[0-9a-f]{6}$/i);
    return match ? `#${match[0].toUpperCase()}` : null;
  }

  function normalizeLineSpeed(speed) {
    const number = Number(speed);
    return Number.isFinite(number)
      ? clamp(Math.round(number / 10) * 10, LINE_SPEED_MIN, LINE_SPEED_MAX)
      : DEFAULT_LINE_SPEED;
  }

  function createStation(candidate, x = candidate.x, y = candidate.y) {
    const cost = stationCostFor(candidate);
    if (state.cash < cost) {
      toast("资金不足，无法建设新车站", true);
      return null;
    }
    const station = {
      id: `station-${state.nextStationId++}`,
      name: candidate.name,
      candidateId: candidate.id,
      category: candidate.category,
      district: candidate.district,
      transferGroup: candidate.transferGroup || null,
      demand: candidate.demand,
      dailyDemand:
        Number(candidate.dailyDemand) ||
        Math.round(DAILY_DEMAND_FACTOR * candidate.demand * candidate.demand),
      weekendDemandMultiplier: Number(candidate.weekendDemandMultiplier) || 1,
      timeDemandProfile: candidate.timeDemandProfile || null,
      region: candidate.region || null,
      x,
      y,
      waiting: [],
      boardsToday: 0,
      transfersToday: 0,
      entryToday: 0,
      exitToday: 0,
      flowToday: 0
    };
    state.stations.push(station);
    stationByIdIndex.set(station.id, station);
    if (station.candidateId) builtCandidateIds.add(station.candidateId);
    state.cash -= cost;
    toast(`已建设「${station.name}」 · -¥${cost.toLocaleString("zh-CN")}元`);
    saveState();
    return station;
  }

  function createGenericStation(x, y) {
    const cost = stationCostFor({ demand: 1.2 });
    if (state.cash < cost) {
      toast("资金不足，无法建设新车站", true);
      return null;
    }
    const station = {
      id: `station-${state.nextStationId++}`,
      name: `站点 ${String(state.genericCounter++).padStart(2, "0")}`,
      candidateId: null,
      category: "社区站点",
      demand: 1.2,
      dailyDemand: Math.round(DAILY_DEMAND_FACTOR * 1.2 * 1.2),
      weekendDemandMultiplier: 1,
      timeDemandProfile: null,
      region: null,
      x,
      y,
      waiting: [],
      boardsToday: 0,
      transfersToday: 0,
      entryToday: 0,
      exitToday: 0,
      flowToday: 0
    };
    state.stations.push(station);
    stationByIdIndex.set(station.id, station);
    state.cash -= cost;
    toast(`已建设「${station.name}」 · -¥${cost.toLocaleString("zh-CN")}元`);
    saveState();
    return station;
  }

  function nearestStation(x, y, maxDistance) {
    let best = null;
    let bestDistance = maxDistance;
    for (const station of state.stations) {
      if (isMacauStationHidden(station)) continue;
      const distance = Math.hypot(station.x - x, station.y - y);
      if (distance < bestDistance) {
        best = station;
        bestDistance = distance;
      }
    }
    return best;
  }

  function nearestCandidate(x, y, maxDistance) {
    let best = null;
    let bestDistance = maxDistance;
    for (const candidate of CANDIDATES) {
      if (builtCandidateIds.has(candidate.id)) continue;
      if (isMacauCandidateHidden(candidate)) continue;
      const distance = Math.hypot(candidate.x - x, candidate.y - y);
      if (distance < bestDistance) {
        best = candidate;
        bestDistance = distance;
      }
    }
    return best;
  }

  function nearestBuildableHit(x, y, maxDistance) {
    let nearestStationHit = null;
    let nearestCandidateHit = null;
    for (const station of state.stations) {
      if (isMacauStationHidden(station)) continue;
      const distance = Math.hypot(station.x - x, station.y - y);
      if (distance <= maxDistance && (!nearestStationHit || distance < nearestStationHit.distance)) {
        nearestStationHit = { type: "station", station, distance };
      }
    }
    for (const candidate of CANDIDATES) {
      if (builtCandidateIds.has(candidate.id)) continue;
      if (isMacauCandidateHidden(candidate)) continue;
      const distance = Math.hypot(candidate.x - x, candidate.y - y);
      if (distance <= maxDistance && (!nearestCandidateHit || distance < nearestCandidateHit.distance)) {
        nearestCandidateHit = { type: "candidate", candidate, distance };
      }
    }
    if (!nearestStationHit) return nearestCandidateHit;
    if (!nearestCandidateHit) return nearestStationHit;
    return nearestCandidateHit.distance <= nearestStationHit.distance
      ? nearestCandidateHit
      : nearestStationHit;
  }

  function nearestUnusedCandidate(x, y, maxDistance) {
    return nearestCandidate(x, y, maxDistance);
  }

  function stationForCandidateOrCreate(candidate) {
    const existing = state.stations.find((station) => station.candidateId === candidate.id);
    if (existing) return existing;
    return createStation(candidate);
  }

  function trainOccupiesPlatform(line, train, stationId) {
    if (!train || train.dwell <= 0 && train.progress >= 0.12) return false;
    const cycle = trainRoute(line, train);
    return cycle[train.cycleIndex] === stationId;
  }

  function movementKey(direction, stationId) {
    return `${direction}|${stationId}`;
  }

  function buildLineMovementSnapshot(line) {
    const platforms = new Map();
    const approaches = new Map();
    const increment = (map, key) => map.set(key, (map.get(key) || 0) + 1);
    for (const train of line.trains) {
      const route = trainRoute(line, train);
      const stationId = route[train.cycleIndex];
      if (!stationId) continue;
      const key = movementKey(train.direction, stationId);
      if (train.dwell > 0 || train.progress < 0.12) increment(platforms, key);
      if (train.progress >= 0.55) {
        if (!approaches.has(key)) approaches.set(key, []);
        approaches.get(key).push({ train, progress: train.progress });
      }
    }
    return { platforms, approaches };
  }

  function approachHoldProgress(line, train, currentStationId, nextStationId, snapshot) {
    const approachKey = movementKey(train.direction, currentStationId);
    const queuedAhead = (snapshot.approaches.get(approachKey) || [])
      .filter((item) => item.train !== train && item.progress > train.progress + 0.02)
      .length;
    const occupied = (snapshot.platforms.get(
      movementKey(train.direction, nextStationId),
    ) || 0) > 0;
    if (!occupied && queuedAhead === 0) return 1;
    return clamp(0.92 - queuedAhead * 0.28, 0.16, 0.92);
  }

  function updateLine(line, deltaMinutes) {
    if (!line || line.stations.length < 2) return;
    if (line.active === false) {
      line.trains = [];
      return;
    }

    const currentServiceDayKey = serviceDayKeyFor(line);
    if (line.serviceDayKey !== currentServiceDayKey) {
      resetLineScheduleState(line);
    }

    const inService = isLineInService(line);
    const scheduledInterval = effectiveLineHeadway(line);
    if (
      inService &&
      Math.abs(scheduledInterval - Number(line.activeInterval || scheduledInterval)) > 0.0001
    ) {
      beginNextScheduleEpoch(line, scheduledInterval);
    }
    if (!inService) {
      for (const train of line.trains) train.retiring = true;
    } else {
      for (const train of line.trains) {
        if (train.dispatchGeneration === line.dispatchGeneration) {
          train.retiring = false;
        }
      }
    }

    const movementSnapshot = buildLineMovementSnapshot(line);
    for (let trainIndex = line.trains.length - 1; trainIndex >= 0; trainIndex -= 1) {
      const train = line.trains[trainIndex];
      if (train.dwell > 0) {
        train.dwell = Math.max(0, train.dwell - deltaMinutes);
        continue;
      }

      const cycle = trainRoute(line, train);
      if (cycle.length < 2) {
        line.trains.splice(trainIndex, 1);
        continue;
      }
      if (train.cycleIndex >= cycle.length) train.cycleIndex = 0;
      const currentStation = stationById(cycle[train.cycleIndex]);
      const nextCycleIndex = (train.cycleIndex + 1) % cycle.length;
      const nextStation = stationById(cycle[nextCycleIndex]);
      if (!currentStation || !nextStation) continue;
      const travelTime = segmentMinutes(currentStation, nextStation, line);
      const previousProgress = train.progress;
      const nextProgress = previousProgress + deltaMinutes / Math.max(0.3, travelTime);
      const currentSegmentIndex = forwardSegmentIndex(line, currentStation, nextStation);
      if (
        inService &&
        line.depot &&
        train.id === line.depotFirstTrainId &&
        currentSegmentIndex === line.depot.afterIndex &&
        previousProgress < 0.5 &&
        nextProgress >= 0.5
      ) {
        line.depotMeetingSeen = true;
        line.dispatchClosed = true;
      }
      if (
        !inService &&
        train.retiring &&
        line.depot &&
        currentSegmentIndex === line.depot.afterIndex &&
        previousProgress < 0.5 &&
        nextProgress >= 0.5
      ) {
        line.trains.splice(trainIndex, 1);
        continue;
      }
      train.progress = nextProgress;
      const holdProgress = approachHoldProgress(
        line,
        train,
        currentStation.id,
        nextStation.id,
        movementSnapshot,
      );
      if (train.progress >= holdProgress && holdProgress < 1) {
        train.progress = holdProgress;
        continue;
      }
      if (train.progress < 1) continue;

      train.progress = 0;
      train.cycleIndex = nextCycleIndex;
      const loopAnchorArrival = line.isLoop && nextCycleIndex === 0;
      const terminalArrival = !line.isLoop && nextCycleIndex === cycle.length - 1;
      if (
        (terminalArrival || loopAnchorArrival) &&
        !depotModeEnabled &&
        !line.dispatchClosed &&
        train.dispatchGeneration === line.dispatchGeneration
      ) {
        line.dispatchClosed = true;
      }
      processTrainArrival(
        line,
        train,
        nextStation,
        terminalArrival || (loopAnchorArrival && (train.retiring || !inService))
      );

      if (terminalArrival || loopAnchorArrival) {
        if ((train.retiring || !inService) && !(depotModeEnabled && line.depot)) {
          line.trains.splice(trainIndex, 1);
          continue;
        }
        if (!line.isLoop) train.direction *= -1;
        train.cycleIndex = 0;
        if (terminalArrival) boardTrainAtStation(line, train, nextStation);
      }
      train.dwell = 0.4;
    }
    if (inService) {
      if (line.trains.length === 0) {
        line.dispatchClosed = false;
        line.dispatchGeneration = (line.dispatchGeneration || 0) + 1;
        line.dispatchEpochStartElapsed = serviceElapsedMinutes(line);
        line.serviceElapsedBase = line.dispatchEpochStartElapsed;
        line.dispatchSlot = 0;
        line.forwardDispatched = 0;
        line.reverseDispatched = 0;
        line.extraDispatched = false;
      }
      dispatchDueLineDepartures(line);
    }
  }

  function updateOperatingEconomy(deltaMinutes) {
    let rollingCost = 0;
    for (const line of state.lines) {
      if (line.active !== false && (isLineInService(line) || line.trains.length)) {
        rollingCost += lineOperatingCostPerMinute(line);
      }
    }
    const connected = connectedStationIds().size;
    const cost = (rollingCost + connected * 2.8) * deltaMinutes;
    state.cash -= cost;
    state.costToday += cost;
  }

  function lineOperatingCostPerMinute(line) {
    const cars = FORMATIONS.includes(Number(line.cars)) ? Number(line.cars) : 6;
    const type = normalizeTrainType(line.trainType);
    return line.trains.length * (1.2 + cars * TRAIN_TYPES[type].operatingFactor);
  }

  function updateReputation(deltaMinutes) {
    const connected = [...connectedStationIds()]
      .map(stationById)
      .filter(Boolean);
    if (!connected.length) return;
    const averageWaiting = connected.reduce((sum, station) => sum + stationWaitingPeople(station), 0) / connected.length;
    const severeCount = connected.filter((station) => congestionLevel(stationWaitingPeople(station)) >= 8).length;
    const target = clamp(90 - averageWaiting * 0.42 - severeCount * 2.2, 35, 94);
    const adjustment = clamp(deltaMinutes * 0.012, 0, 0.08);
    state.reputation += (target - state.reputation) * adjustment;
  }

  function shouldResetDailyFlow(
    minutes = state.clockMinutes,
    dayNumber = state.dayNumber,
    lastResetDay = state.lastFlowResetDay,
  ) {
    return minutes >= DAILY_FLOW_RESET_MINUTE_OF_DAY && lastResetDay !== dayNumber;
  }

  function resetDailyFlowCounters() {
    state.ridershipToday = 0;
    state.transfersToday = 0;
    state.revenueToday = 0;
    state.costToday = 0;
    for (const station of state.stations) {
      station.boardsToday = 0;
      station.transfersToday = 0;
      station.entryToday = 0;
      station.exitToday = 0;
      station.flowToday = 0;
      station.waiting = [];
    }
    for (const line of state.lines) {
      line.ridesToday = 0;
      line.revenueToday = 0;
      for (const train of line.trains) train.passengers = [];
    }
    passengerAccumulator = 0;
    state.lastFlowResetDay = state.dayNumber;
  }

  function rollDayIfNeeded() {
    let calendarChanged = false;
    while (state.clockMinutes >= 1440) {
      state.clockMinutes -= 1440;
      state.dayIndex = (state.dayIndex + 1) % 7;
      state.dayNumber += 1;
      calendarChanged = true;
    }
    if (calendarChanged) toast(`新的一天 · ${DAYS[state.dayIndex]}`);
    if (shouldResetDailyFlow()) {
      resetDailyFlowCounters();
      toast("运营日客流已结算");
    }
  }

  function absoluteGameMinute() {
    return state.dayNumber * 1440 + state.clockMinutes;
  }

  function chooseSuspendedStations(ratio) {
    const ids = state.stations.map((station) => station.id);
    for (let index = ids.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [ids[index], ids[swapIndex]] = [ids[swapIndex], ids[index]];
    }
    const count = Math.round(ids.length * ratio);
    return ids.slice(0, count);
  }

  function ensureSpecialEventPopup() {
    let popup = document.getElementById("specialEventPopup");
    if (popup) return popup;
    popup = document.createElement("section");
    popup.id = "specialEventPopup";
    popup.className = "special-event-popup";
    popup.innerHTML = `
      <button type="button" class="special-event-close" aria-label="关闭特殊事件提示">×</button>
      <span class="special-event-eyebrow">特殊事件</span>
      <h2 id="specialEventTitle"></h2>
      <p id="specialEventDescription"></p>
      <small id="specialEventDuration"></small>
    `;
    document.body.appendChild(popup);
    popup.querySelector(".special-event-close").addEventListener("click", () => {
      popup.classList.remove("active");
    });
    return popup;
  }

  function showSpecialEventPopup(event) {
    const popup = ensureSpecialEventPopup();
    popup.querySelector("#specialEventTitle").textContent = event.name;
    popup.querySelector("#specialEventDescription").textContent = event.effectText;
    popup.querySelector("#specialEventDuration").textContent =
      `持续时间：${event.durationHours} 小时`;
    clearTimeout(specialEventPopupTimer);
    requestAnimationFrame(() => popup.classList.add("active"));
    specialEventPopupTimer = window.setTimeout(
      () => popup.classList.remove("active"),
      SPECIAL_EVENT_POPUP_MS,
    );
  }

  function restoreBackgroundMusicAfterEventSound() {
    if (!eventAudioDucking) return;
    eventAudioDucking = false;
    if (dom.bgMusic) dom.bgMusic.volume = volumeBeforeEventDuck;
  }

  function playSpecialEventSound() {
    if (!eventAudio) {
      eventAudio = new Audio(new URL("special-event-trigger.mp3", window.location.href).href);
      eventAudio.volume = SPECIAL_EVENT_AUDIO_VOLUME;
      eventAudio.addEventListener("ended", restoreBackgroundMusicAfterEventSound);
    }
    if (dom.bgMusic && !dom.bgMusic.paused) {
      volumeBeforeEventDuck = dom.bgMusic.volume;
      eventAudioDucking = true;
      dom.bgMusic.volume = volumeBeforeEventDuck * 0.4;
    }
    eventAudio.pause();
    eventAudio.currentTime = 0;
    const playback = eventAudio.play();
    if (playback?.catch) {
      playback.catch(restoreBackgroundMusicAfterEventSound);
    }
  }

  function startSpecialEvent(definition) {
    if (state.specialEvent) return false;
    const networkStations = state.stations.filter(
      (station) => stationLines(station.id).length > 0,
    );
    let suspended = [];
    let suspendedLines = [];
    let targetStation = null;
    let effectText = definition.description;
    if (definition.id === "heavyRain") {
      suspended = chooseSuspendedStations(definition.stationClosureRatio);
      effectText = `${definition.description} 当前影响 ${suspended.length} 座车站。`;
    } else if (definition.id === "musicFestival") {
      if (!networkStations.length) return false;
      targetStation = networkStations[Math.floor(Math.random() * networkStations.length)];
      effectText =
        `${targetStation.name}站未来 2 小时出站客流上升 70%，` +
        `随后 2 小时进站客流上升 70%。`;
    } else if (definition.id === "marathon") {
      if (!networkStations.length) return false;
      targetStation = networkStations[Math.floor(Math.random() * networkStations.length)];
      suspended = [targetStation.id];
      effectText =
        `${targetStation.name}站 05:00–09:00 暂停运营，` +
        `09:00–11:00 恢复开放且进站客流上升 20%。`;
    } else if (definition.id === "typhoon") {
      suspended = elevatedGroundStationIdsForEvent();
      suspendedLines = state.lines
        .filter((line) => line.active !== false && Math.random() < 0.45)
        .map((line) => line.id);
      effectText =
        `${definition.description} 当前有 ${suspendedLines.length} 条线路全线停运。` +
        ` 高架、地面车站停运规则已在代码中预留。`;
    }
    state.suspendedStationIds = suspended;
    state.suspendedLineIds = suspendedLines;
    syncSuspendedStationSet();
    state.specialEvent = {
      id: definition.id,
      name: definition.name,
      description: definition.description,
      durationHours: definition.durationHours,
      remainingMinutes: definition.durationHours * 60,
      demandMultiplier: definition.demandMultiplier,
      affectedStationCount: ["musicFestival", "marathon"].includes(definition.id)
        ? 1
        : suspended.length,
      targetStationId: targetStation?.id || null,
      targetStationName: targetStation?.name || "",
      stationReopened: definition.id !== "marathon",
      effectText,
      startedAtMinute: absoluteGameMinute()
    };
    rerouteAllWaiting(false);
    showSpecialEventPopup(state.specialEvent);
    playSpecialEventSound();
    return true;
  }

  function endSpecialEvent() {
    if (!state.specialEvent) return;
    const name = state.specialEvent.name;
    const suspendedLines = [...(state.suspendedLineIds || [])];
    state.specialEvent = null;
    state.suspendedStationIds = [];
    state.suspendedLineIds = [];
    syncSuspendedStationSet();
    rerouteAllWaiting(false);
    for (const lineId of suspendedLines) {
      const line = lineById(lineId);
      if (line) rebuildTrains(line);
    }
    toast(`${name}已结束`);
  }

  function updateSpecialEvent(deltaMinutes) {
    if (!state.specialEvent) return;
    state.specialEvent.remainingMinutes -= deltaMinutes;
    if (
      state.specialEvent.id === "marathon" &&
      !state.specialEvent.stationReopened &&
      specialEventElapsedMinutes() >= 240
    ) {
      state.suspendedStationIds = state.suspendedStationIds.filter(
        (stationId) => stationId !== state.specialEvent.targetStationId,
      );
      state.specialEvent.stationReopened = true;
      syncSuspendedStationSet();
      rerouteAllWaiting(false);
      toast(`${state.specialEvent.targetStationName}站已恢复开放`);
    }
    if (state.specialEvent.remainingMinutes <= 0) endSpecialEvent();
  }

  function maybeTriggerSpecialEvent() {
    if (state.specialEvent) return false;
    const hour = Math.floor((((state.clockMinutes % 1440) + 1440) % 1440) / 60);
    const eligible = Object.values(SPECIAL_EVENTS).filter((definition) => {
      if (definition.allowedHourStart == null) return true;
      return hour >= definition.allowedHourStart && hour <= definition.allowedHourEnd;
    });
    for (let index = eligible.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [eligible[index], eligible[swapIndex]] = [eligible[swapIndex], eligible[index]];
    }
    for (const definition of eligible) {
      let chance = definition.chances?.[CITY_ID] ?? 0;
      if (definition.id === "musicFestival") {
        const isWeekend = state.dayIndex === 5 || state.dayIndex === 6;
        chance = clamp(chance * (isWeekend ? 3 : 0.4), 0, 1);
      }
      if (chance > 0 && Math.random() < chance && startSpecialEvent(definition)) {
        return true;
      }
    }
    return false;
  }

  function simulate(deltaMinutes) {
    const previousAbsoluteMinute = absoluteGameMinute();
    state.clockMinutes += deltaMinutes;
    rollDayIfNeeded();
    const currentAbsoluteMinute = absoluteGameMinute();
    updateSpecialEvent(deltaMinutes);
    if (
      Math.floor(previousAbsoluteMinute / 60) !==
      Math.floor(currentAbsoluteMinute / 60)
    ) {
      maybeTriggerSpecialEvent();
    }
    updateOperatingEconomy(deltaMinutes);
    for (const line of state.lines) updateLine(line, deltaMinutes);
    passengerAccumulator += deltaMinutes;
    if (passengerAccumulator >= 1) {
      generatePassengers();
      passengerAccumulator = 0;
    }
    updateReputation(deltaMinutes);
  }

  function startNewLine() {
    if (state.draft) return;
    setTool("line", false);
    state.draft = {
      mode: "new",
      lineId: null,
      color: LINE_COLORS[state.lines.length % LINE_COLORS.length],
      stationIds: [],
      nodes: [],
      baselineNodeIds: [],
      history: [],
      closeLoop: false
    };
    state.selected = null;
    updateDraftUI();
    renderInspector();
    dom.hint.classList.add("hidden");
  }

  function startExtendLine(line) {
    if (!line || state.draft) return;
    setTool("line", false);
    state.draft = {
      mode: "extend-select",
      lineId: line.id,
      color: line.color,
      stationIds: [...line.stations],
      nodes: structuredClone(line.nodes || []),
      baselineNodeIds: (line.nodes || []).map((node) => node.id),
      history: [],
      closeLoop: false
    };
    fitLineOverview(line);
    updateDraftUI();
    renderInspector();
    dom.hint.classList.add("hidden");
  }

  function fitLineOverview(line) {
    const stations = line.stations.map(stationById).filter(Boolean);
    if (!stations.length) return;
    const minX = Math.min(...stations.map((station) => station.x));
    const maxX = Math.max(...stations.map((station) => station.x));
    const minY = Math.min(...stations.map((station) => station.y));
    const maxY = Math.max(...stations.map((station) => station.y));
    const rect = canvas.getBoundingClientRect();
    const padding = 150;
    const width = Math.max(40, maxX - minX);
    const height = Math.max(40, maxY - minY);
    view.scale = clamp(
      Math.min((rect.width - padding * 2) / width, (rect.height - padding * 2) / height),
      view.minScale,
      view.maxScale,
    );
    view.offsetX = rect.width / 2 - ((minX + maxX) / 2) * view.scale;
    view.offsetY = rect.height / 2 - ((minY + maxY) / 2) * view.scale;
    constrainView();
    mapLayerSignature = "";
  }

  function beginDraftExtension(endpoint) {
    if (state.draft?.mode !== "extend-select") return;
    const ids = [...state.draft.stationIds];
    let nodes = structuredClone(state.draft.nodes || []);
    if (endpoint === "start") {
      ids.reverse();
      const lastSegment = state.draft.stationIds.length - 2;
      const segmentCounts = new Map();
      for (const node of nodes) {
        segmentCounts.set(node.afterIndex, (segmentCounts.get(node.afterIndex) || 0) + 1);
      }
      nodes = nodes.map((node) => ({
        ...node,
        afterIndex: Math.max(0, lastSegment - node.afterIndex),
        order: Math.max(0, (segmentCounts.get(node.afterIndex) || 1) - 1 - (node.order || 0)),
      }));
    }
    state.draft = {
      ...state.draft,
      mode: "extend",
      stationIds: ids,
      nodes,
    };
    updateDraftUI();
    renderAll();
  }

  function renderExtensionChooser() {
    const shell = canvas.closest(".map-shell");
    if (!shell) return;
    let chooser = document.getElementById("extensionChooser");
    if (state.draft?.mode !== "extend-select") {
      chooser?.remove();
      return;
    }
    const line = lineById(state.draft.lineId);
    if (!line || line.stations.length < 2) return;
    if (!chooser) {
      chooser = document.createElement("div");
      chooser.id = "extensionChooser";
      chooser.className = "extension-chooser";
      shell.appendChild(chooser);
    }
    if (chooser.dataset.lineId !== line.id) {
      const endpoints = [
        { key: "start", station: stationById(line.stations[0]) },
        { key: "end", station: stationById(line.stations[line.stations.length - 1]) },
      ].filter((item) => item.station);
      chooser.dataset.lineId = line.id;
      chooser.innerHTML = endpoints.map(({ key, station }) => `
        <div class="extension-endpoint-card" data-extension-card="${key}">
          <strong>${escapeHtml(station.name)}站</strong>
          <button type="button" data-extension-endpoint="${key}">从该站延长</button>
        </div>
      `).join("");
      chooser.querySelectorAll("[data-extension-endpoint]").forEach((button) => {
        button.addEventListener("click", () => beginDraftExtension(button.dataset.extensionEndpoint));
      });
    }
    const rect = canvas.getBoundingClientRect();
    for (const [key, stationId] of [
      ["start", line.stations[0]],
      ["end", line.stations[line.stations.length - 1]],
    ]) {
      const station = stationById(stationId);
      const card = chooser.querySelector(`[data-extension-card="${key}"]`);
      if (!station || !card) continue;
      card.style.left = `${clamp(view.offsetX + station.x * view.scale + 14, 8, rect.width - 184)}px`;
      card.style.top = `${clamp(view.offsetY + station.y * view.scale - 76, 8, rect.height - 88)}px`;
    }
  }

  function closesDraftLoop(draft, stationId) {
    return Boolean(
      draft &&
      Array.isArray(draft.stationIds) &&
      draft.stationIds.length >= 3 &&
      stationId === draft.stationIds[0],
    );
  }

  function addStationToDraft(station) {
    if (!state.draft || !station) return;
    const ids = state.draft.stationIds;
    if (ids.includes(station.id)) {
      if (closesDraftLoop(state.draft, station.id)) {
        state.draft.closeLoop = true;
        finishDraft();
      } else if (station.id === ids[0]) {
        toast("环线至少需要连接 3 座车站", true);
      } else {
        toast("同一线路不能重复经过该站");
      }
      return;
    }
    const previousStation = ids.length ? stationById(ids[ids.length - 1]) : null;
    if (previousStation && !isAllowedCrossRegionConnection(previousStation, station)) {
      showGameNotice(
        "线路连接限制",
        "珠海线路和澳门线路只能在珠海站或横琴连接",
        "跨境线路",
        "知道了",
      );
      return;
    }
    ids.push(station.id);
    state.draft.history.push({ type: "station", id: station.id });
    updateDraftUI();
    saveState();
  }

  function addNodeToDraft(point) {
    if (!state.draft) return;
    if (!state.draft.stationIds.length) {
      toast("请先在线路中选择第一座车站，再添加节点", true);
      return;
    }
    state.draft.nodes ||= [];
    const afterIndex = state.draft.stationIds.length - 1;
    const order = state.draft.nodes.filter((node) => node.afterIndex === afterIndex).length;
    state.draft.nodes.push({
      id: `node-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      x: point.x,
      y: point.y,
      afterIndex,
      order,
    });
    state.draft.history.push({
      type: "node",
      id: state.draft.nodes[state.draft.nodes.length - 1].id,
    });
    updateDraftUI();
    toast("已添加线路节点");
    saveState();
  }

  function finishDraft() {
    const draft = state.draft;
    if (!draft) return;
    if (draft.stationIds.length < 2) {
      toast("至少连接两个车站才能完成线路", true);
      return;
    }
    for (let index = 1; index < draft.stationIds.length; index += 1) {
      const previous = stationById(draft.stationIds[index - 1]);
      const current = stationById(draft.stationIds[index]);
      if (previous && current && !isAllowedCrossRegionConnection(previous, current)) {
        showGameNotice(
          "线路连接限制",
          "珠海线路和澳门线路只能在珠海站或横琴连接",
          "跨境线路",
          "知道了",
        );
        return;
      }
    }

    let lineRequiringDepot = null;
    if (draft.mode === "new") {
      if (state.cash < LINE_COST) {
        toast("资金不足，无法开通新线路", true);
        return;
      }
      state.cash -= LINE_COST;
      const line = {
        id: `line-${state.nextLineId++}`,
        name: "",
        color: draft.color,
        stations: [...draft.stationIds],
        nodes: (draft.nodes || []).filter(
          (node) => node.afterIndex < draft.stationIds.length - 1 || draft.closeLoop,
        ),
        interval: 5,
        schedule: { peak: 3, offPeak: 5, low: 8 },
        cars: 6,
        trainType: "B",
        speedKmh: DEFAULT_LINE_SPEED,
        isLoop: Boolean(draft.closeLoop),
        serviceStart: DEFAULT_SERVICE_START,
        serviceEnd: DEFAULT_SERVICE_END,
        dailyRuns: DEFAULT_DAILY_RUNS,
        active: true,
        depot: null,
        ridesToday: 0,
        revenueToday: 0,
        trains: []
      };
      state.lines.push(line);
      lineRequiringDepot = line;
      state.selected = { type: "line", id: line.id };
      toast(`线路 ${state.lines.length} 已开通 · -${formatMoney(LINE_COST)}`);
    } else {
      const line = lineById(draft.lineId);
      if (!line) {
        toast("线路不存在，无法延长", true);
        return;
      }
      line.stations = [...draft.stationIds];
      line.nodes = (draft.nodes || []).filter(
        (node) => node.afterIndex < draft.stationIds.length - 1 || draft.closeLoop,
      );
      if (draft.closeLoop) line.isLoop = true;
      state.selected = { type: "line", id: line.id };
      toast("线路走向已更新");
    }

    state.draft = null;
    nodeOverlayLineId = null;
    rebuildNetwork();
    rerouteAllWaiting();
    setTool("select");
    updateDraftUI();
    renderInspector();
    saveState();
    if (depotModeEnabled && lineRequiringDepot) {
      requestDepotForLines([lineRequiringDepot.id]);
    }
  }

  function cancelDraft() {
    state.draft = null;
    nodeOverlayLineId = null;
    setTool("select");
    updateDraftUI();
    renderInspector();
  }

  function undoDraftStation() {
    if (!state.draft) return;
    if (!state.draft.history?.length) {
      toast("没有可撤销的新增节点或车站");
      return;
    }
    const lastAction = state.draft.history.pop();
    if (lastAction.type === "node") {
      state.draft.nodes = (state.draft.nodes || []).filter(
        (node) => node.id !== lastAction.id,
      );
      toast("已撤销上一个节点");
    } else {
      state.draft.stationIds = state.draft.stationIds.filter(
        (stationId) => stationId !== lastAction.id,
      );
      state.draft.nodes = (state.draft.nodes || []).filter(
        (node) => node.afterIndex < Math.max(0, state.draft.stationIds.length - 1),
      );
      toast("已撤销上一座车站");
    }
    updateDraftUI();
    saveState();
  }

  function deleteSelectedLine() {
    if (!state.selected || state.selected.type !== "line") return;
    const line = lineById(state.selected.id);
    if (!line) return;
    if (!window.confirm(`确定删除这条 ${line.stations.length} 站线路吗？沿线车站会保留。`)) return;
    state.lines = state.lines.filter((item) => item.id !== line.id);
    depotSetupQueue = depotSetupQueue.filter((lineId) => lineId !== line.id);
    if (depotMoveLineId === line.id) depotMoveLineId = null;
    state.selected = null;
    rebuildNetwork();
    rerouteAllWaiting();
    renderInspector();
    saveState();
    toast("线路已删除，沿线车站保留");
  }

  function toggleLineService(line) {
    line.active = line.active === false;
    rebuildTrains(line);
    rerouteAllWaiting();
    renderInspector();
    saveState();
    toast(line.active ? "线路已恢复运营" : "线路已暂停运营");
  }

  function selectEntity(type, id) {
    if (type !== "line" || state.selected?.type !== "line" || state.selected.id !== id) {
      nodeOverlayLineId = null;
    }
    state.selected = { type, id };
    renderInspector();
  }

  function setTool(tool, makeNewLine = false) {
    if (tool === "line" && makeNewLine) {
      startNewLine();
      return;
    }
    if (tool !== "line" && state.draft) {
      state.draft = null;
      updateDraftUI();
    }
    state.tool = tool;
    document.querySelectorAll(".tool-btn[data-tool]").forEach((button) => {
      button.classList.toggle("active", button.dataset.tool === tool);
    });
    canvas.classList.toggle("build-mode", tool !== "select");
    stationBrowserManuallyClosed = false;
    if (tool === "station") {
      renderStationBrowser();
      dom.stationBrowser.classList.remove("hidden");
    } else {
      dom.stationBrowser.classList.add("hidden");
    }
  }

  function updateDraftUI() {
    updateColorPicker();
    if (!state.draft) {
      dom.draftBar.classList.add("hidden");
      document.getElementById("extensionChooser")?.remove();
      dom.hint.classList.add("hidden");
      return;
    }
    if (state.draft.mode === "extend-select") {
      dom.draftBar.classList.add("hidden");
      dom.hint.classList.add("hidden");
      return;
    }
    dom.draftBar.classList.remove("hidden");
    dom.hint.classList.add("hidden");
    dom.draftTitle.textContent = state.draft.mode === "extend"
      ? "正在延长现有线路"
      : `正在绘制线路 ${state.lines.length + 1}`;
    dom.draftDescription.textContent = state.draft.stationIds.length
      ? `已连接 ${state.draft.stationIds.length} 站 · 点击候选站继续，点击空白处添加线路节点`
      : "点击候选站点开始；连线过程中可在空白处添加线路节点";
    document.getElementById("draftFinishBtn").disabled = state.draft.stationIds.length < 2;
  }

  function updateColorPicker() {
    dom.draftColors.innerHTML = "";
    if (!state.draft) return;

    const appendSwatch = (rowElement, item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `color-swatch${state.draft.color === item.color ? " active" : ""}`;
      button.style.setProperty("--swatch-color", item.color);
      button.dataset.label = item.label;
      button.title = `${item.label} · ${item.color}`;
      button.setAttribute("aria-label", button.title);
      button.disabled = state.draft.mode === "extend";
      const label = document.createElement("span");
      label.className = "swatch-label";
      label.textContent = item.label;
      button.appendChild(label);
      button.addEventListener("click", () => {
        state.draft.color = item.color;
        updateColorPicker();
      });
      rowElement.appendChild(button);
    };

    const appendGroup = (title, className, rows) => {
      const group = document.createElement("section");
      group.className = `palette-group ${className}`;
      const heading = document.createElement("span");
      heading.className = "palette-group-title";
      heading.textContent = title;
      group.appendChild(heading);
      const rowStack = document.createElement("div");
      rowStack.className = "palette-rows";
      rows.forEach((rowItems, rowIndex) => {
        const rowElement = document.createElement("div");
        rowElement.className = `color-row palette-row-${rowIndex}`;
        for (const item of rowItems) appendSwatch(rowElement, item);
        rowStack.appendChild(rowElement);
      });
      group.appendChild(rowStack);
      dom.draftColors.appendChild(group);
    };

    let officialIndex = 0;
    const officialRows = OFFICIAL_PALETTE_ROW_SIZES.map((rowSize) => {
      const row = OFFICIAL_LINE_COLORS.slice(officialIndex, officialIndex + rowSize).map((item) => ({
        color: item.color,
        label: item.label || (item.line === "APM" ? "APM线" : `${item.line}号线`)
      }));
      officialIndex += rowSize;
      return row;
    });
    const extraRows = [];
    let extraIndex = 0;
    for (const extraCount of EXTRA_PALETTE_ROW_SIZES) {
      extraRows.push(
        EXTRA_LINE_COLORS
          .slice(extraIndex, extraIndex + extraCount)
          .map((color, index) => ({
            color,
            label: EXTRA_COLOR_NAMES[extraIndex + index] || color
          }))
      );
      extraIndex += extraCount;
    }

    if (!CITY_THEME.hideOfficialPalette) {
      appendGroup(CITY_THEME.officialPaletteTitle || "广州地铁线路标识色", "palette-group-official", officialRows);
    }
    appendGroup(CITY_THEME.hideOfficialPalette ? "色盘" : "其他颜色", "palette-group-other", extraRows);

    const freeGroup = document.createElement("section");
    freeGroup.className = "palette-group palette-group-free";
    freeGroup.innerHTML = `
      <span class="palette-group-title">自由选色</span>
      <div class="free-color-controls">
        <input id="draftFreeColorInput" type="color" value="${state.draft.color}" aria-label="自由选择线路颜色">
        <input id="draftHexColorInput" type="text" maxlength="7" value="${state.draft.color.replace("#", "")}" placeholder="RRGGBB" aria-label="输入六位十六进制色号">
        <button id="applyDraftHexColorBtn" type="button">应用</button>
      </div>
    `;
    const freeColorInput = freeGroup.querySelector("#draftFreeColorInput");
    const hexInput = freeGroup.querySelector("#draftHexColorInput");
    const applyHexButton = freeGroup.querySelector("#applyDraftHexColorBtn");
    const extendLocked = state.draft.mode === "extend";
    freeColorInput.disabled = extendLocked;
    hexInput.disabled = extendLocked;
    applyHexButton.disabled = extendLocked;
    freeColorInput.addEventListener("input", () => {
      state.draft.color = freeColorInput.value;
      updateColorPicker();
    });
    const applyDraftHex = () => {
      const color = normalizeHexColor(hexInput.value);
      if (!color) {
        toast("请输入六位十六进制色号，例如 1A2B3C", true);
        hexInput.value = state.draft.color.replace("#", "");
        return;
      }
      state.draft.color = color;
      updateColorPicker();
    };
    applyHexButton.addEventListener("click", applyDraftHex);
    hexInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        applyDraftHex();
      }
    });
    dom.draftColors.appendChild(freeGroup);
  }

  function toast(message, warn = false) {
    const item = document.createElement("div");
    item.className = `toast${warn ? " warn" : ""}`;
    item.textContent = message;
    dom.toastStack.appendChild(item);
    window.setTimeout(() => item.remove(), 2600);
  }

  function openRenameModal(stationId) {
    const station = stationById(stationId);
    if (!station) return;
    renameTargetId = stationId;
    const input = document.getElementById("renameInput");
    const datalist = document.getElementById("stationNameOptions");
    const options = new Set([
      ...CANDIDATES.map((candidate) => candidate.name),
      ...state.stations.map((item) => item.name)
    ].filter(Boolean));
    datalist.innerHTML = [...options]
      .map((name) => `<option value="${name.replace(/"/g, "&quot;")}"></option>`)
      .join("");
    input.value = station.name;
    document.getElementById("renameModal").classList.remove("hidden");
    window.setTimeout(() => {
      input.focus();
      input.select();
    }, 40);
  }

  function confirmRename() {
    const input = document.getElementById("renameInput");
    const name = input.value.trim();
    const station = stationById(renameTargetId);
    if (!station || !name) {
      closeRenameModal();
      return;
    }
    station.name = name;
    renameTargetId = null;
    closeRenameModal();
    renderInspector();
    saveState();
    toast(`车站已命名为「${name}」`);
  }

  function closeRenameModal() {
    document.getElementById("renameModal").classList.add("hidden");
  }

  function handleMapClick(event) {
    if (!started || helpOpen) return;
    if (state.draft?.mode === "extend-select") return;
    const point = eventToWorld(event);
    const buildThreshold = Math.max(0.02, 14 / view.scale);
    const stationThreshold = Math.max(0.01, 6.5 / view.scale);

    if (depotModeEnabled && (depotSetupQueue.length || depotMoveLineId)) {
      const targetLineId = depotMoveLineId || depotSetupQueue[0];
      const segmentHit = hitTestLineSegment(
        point.x,
        point.y,
        Math.max(0.012, 13 / view.scale),
        targetLineId,
      );
      if (!segmentHit) {
        toast("请点击当前线路上的一段区间设置车库", true);
        return;
      }
      completeDepotPlacement(segmentHit.line, segmentHit.index);
      return;
    }

    if (depotModeEnabled && state.tool === "select") {
      const depotHit = hitTestDepot(point.x, point.y, Math.max(0.01, 9 / view.scale));
      if (depotHit) {
        depotPausedBeforeSetup = state.paused;
        state.paused = true;
        depotMoveLineId = depotHit.line.id;
        state.selected = { type: "line", id: depotHit.line.id };
        renderAll();
        toast("请点击该线路的新区间以移动车库", true);
        return;
      }
    }

    if (state.tool === "station") {
      const hit = nearestBuildableHit(point.x, point.y, buildThreshold);
      if (hit?.type === "station") {
        selectEntity("station", hit.station.id);
        return;
      }
      if (!hit?.candidate) {
        toast("只能选择地图上标出的现有站点", true);
        return;
      }
      const station = createStation(hit.candidate);
      if (station) {
        selectEntity("station", station.id);
        renderAll();
      }
      return;
    }

    if (state.tool === "line") {
      if (!state.draft) startNewLine();
      const hit = nearestBuildableHit(point.x, point.y, buildThreshold);
      if (hit?.type === "station") {
        addStationToDraft(hit.station);
        renderAll();
        return;
      }
      if (!hit?.candidate) {
        addNodeToDraft(point);
        renderAll();
        return;
      }
      const station = createStation(hit.candidate);
      if (station) {
        addStationToDraft(station);
        renderAll();
      }
      return;
    }

    if (nodeOverlayLineId) {
      const nodeHit = nearestVisibleNode(point.x, point.y, Math.max(0.008, 7 / view.scale));
      if (nodeHit) {
        if (window.confirm("删除这个线路节点吗？")) {
          nodeHit.line.nodes = (nodeHit.line.nodes || []).filter(
            (node) => node.id !== nodeHit.node.id,
          );
          rebuildLineRenderPathCache();
          rebuildNetwork();
          renderAll();
          saveState();
          toast("线路节点已删除");
        }
        return;
      }
    }

    const trainHit = hitTestTrain(point.x, point.y, Math.max(4, 13 / view.scale));
    if (trainHit) {
      selectTrain(trainHit.line, trainHit.train);
      return;
    }

    const station = nearestStation(point.x, point.y, stationThreshold);
    if (station) {
      selectEntity("station", station.id);
      return;
    }

    const lineHit = hitTestLine(point.x, point.y, 11 / view.scale);
    if (lineHit) {
      selectEntity("line", lineHit.id);
      return;
    }
    state.selected = null;
    renderInspector();
  }

  function nearestVisibleNode(x, y, maxDistance) {
    const line = lineById(nodeOverlayLineId);
    if (!line) return null;
    let best = null;
    let bestDistance = maxDistance;
    for (const node of line.nodes || []) {
      const distance = Math.hypot(node.x - x, node.y - y);
      if (distance <= bestDistance) {
        best = { line, node, distance };
        bestDistance = distance;
      }
    }
    return best;
  }

  function closeStationLineMenu() {
    document.getElementById("stationLineMenu")?.remove();
  }

  function openStationLineMenu(station, event) {
    closeStationLineMenu();
    const lines = stationLines(station.id);
    if (!lines.length) {
      toast("该车站尚未加入任何线路", true);
      return;
    }
    const shell = canvas.closest(".map-shell");
    if (!shell) return;
    const rect = shell.getBoundingClientRect();
    const menu = document.createElement("div");
    menu.id = "stationLineMenu";
    menu.className = "station-line-menu";
    menu.innerHTML = `
      <strong>${escapeHtml(station.name)}</strong>
      <small>从哪条线路中删除该站？</small>
      ${lines.map((line) => {
        const index = state.lines.findIndex((item) => item.id === line.id) + 1;
        return `<button type="button" data-remove-line-id="${line.id}">
          从 ${escapeHtml(getLineDisplayName(line, index))} 删除
        </button>`;
      }).join("")}
      <button type="button" class="ghost" data-cancel-station-menu>取消</button>
    `;
    menu.style.left = `${clamp(event.clientX - rect.left + 8, 8, rect.width - 224)}px`;
    menu.style.top = `${clamp(event.clientY - rect.top + 8, 8, rect.height - 180)}px`;
    shell.appendChild(menu);
    menu.addEventListener("click", (menuEvent) => {
      if (menuEvent.target.closest("[data-cancel-station-menu]")) {
        closeStationLineMenu();
        return;
      }
      const button = menuEvent.target.closest("[data-remove-line-id]");
      if (!button) return;
      removeStationFromLine(station, button.dataset.removeLineId);
      closeStationLineMenu();
    });
  }

  function removeStationFromLine(station, lineId) {
    const line = lineById(lineId);
    if (!line) return;
    const index = line.stations.indexOf(station.id);
    if (index < 0) return;
    const remaining = line.stations.filter((id) => id !== station.id);
    if (remaining.length < 2) {
      if (!window.confirm("删除后该线路不足两站，将同时删除整条线路。确定继续吗？")) return;
      state.lines = state.lines.filter((item) => item.id !== line.id);
      state.selected = null;
    } else {
      line.stations = remaining;
      line.nodes = (line.nodes || [])
        .filter((node) => node.afterIndex !== index - 1 && node.afterIndex !== index)
        .map((node) => ({
          ...node,
          afterIndex: node.afterIndex > index ? node.afterIndex - 1 : node.afterIndex
        }));
      if (line.depot) {
        const maxDepotSegment = line.isLoop
          ? line.stations.length - 1
          : Math.max(0, line.stations.length - 2);
        line.depot.afterIndex = clamp(
          line.depot.afterIndex >= index ? line.depot.afterIndex - 1 : line.depot.afterIndex,
          0,
          maxDepotSegment,
        );
      }
      state.selected = { type: "line", id: line.id };
    }
    rebuildNetwork();
    rerouteAllWaiting();
    renderInspector();
    renderAll();
    saveState();
    toast(`已从 ${getLineDisplayName(line, state.lines.indexOf(line) + 1)} 删除「${station.name}」`);
  }

  function hitTestLine(x, y, tolerance) {
    for (const line of [...state.lines].reverse()) {
      const segmentCount = line.isLoop ? line.stations.length : line.stations.length - 1;
      for (let i = 0; i < segmentCount; i += 1) {
        const a = stationById(line.stations[i]);
        const b = stationById(line.stations[(i + 1) % line.stations.length]);
        if (!a || !b) continue;
        if (distanceToSegment(x, y, a, b) <= tolerance) return line;
      }
    }
    return null;
  }

  function hitTestTrain(x, y, tolerance) {
    let best = null;
    let bestDistance = tolerance;
    for (const line of state.lines) {
      if (!isLineInService(line) || line.stations.length < 2) continue;
      for (const train of line.trains) {
        const position = trainWorldState(line, train);
        if (!position) continue;
        const distance = Math.hypot(position.x - x, position.y - y);
        if (distance < bestDistance) {
          best = { line, train };
          bestDistance = distance;
        }
      }
    }
    return best;
  }

  function selectTrain(line, train) {
    state.selected = { type: "train", id: train.id, lineId: line.id };
    renderInspector();
  }

  function distanceToSegment(px, py, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;
    if (!lengthSquared) return Math.hypot(px - a.x, py - a.y);
    const t = clamp(((px - a.x) * dx + (py - a.y) * dy) / lengthSquared, 0, 1);
    return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
  }

  function centerChange(key) {
    const line = lineById(key);
    return Boolean(line && line.stations.length);
  }

  function eventToWorld(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left - view.offsetX) / view.scale,
      y: (event.clientY - rect.top - view.offsetY) / view.scale
    };
  }

  function handleMapMove(event) {
    mouseWorld = eventToWorld(event);
    const threshold = Math.max(0.01, (state.tool === "select" ? 7.5 : 13) / view.scale);
    if (state.tool === "station" || state.tool === "line") {
      const hit = nearestBuildableHit(mouseWorld.x, mouseWorld.y, threshold);
      hoverStationId = hit?.type === "station" ? hit.station.id : null;
      hoverCandidateId = hit?.type === "candidate" ? hit.candidate.id : null;
    } else {
      const station = nearestStation(mouseWorld.x, mouseWorld.y, threshold);
      hoverStationId = station?.id || null;
      hoverCandidateId = null;
    }

    if (pointer.down) {
      const dx = event.clientX - pointer.lastX;
      const dy = event.clientY - pointer.lastY;
      if (!pointer.moved && (Math.abs(event.clientX - pointer.startX) > 4 || Math.abs(event.clientY - pointer.startY) > 4)) {
        pointer.moved = true;
      }
      if (pointer.moved) {
        panBy(dx, dy);
      }
      pointer.lastX = event.clientX;
      pointer.lastY = event.clientY;
    }

    if (pointer.panning) {
      canvas.style.cursor = pointer.down ? "grabbing" : "grab";
    } else {
      canvas.style.cursor = (hoverStationId || hoverCandidateId) ? "pointer" : (state.tool === "select" ? "grab" : "crosshair");
    }
  }

  function handleMapDown(event) {
    pointer.down = true;
    pointer.button = event.button;
    pointer.startX = event.clientX;
    pointer.startY = event.clientY;
    pointer.lastX = event.clientX;
    pointer.lastY = event.clientY;
    pointer.moved = false;
    pointer.panning = true;
    canvas.style.cursor = pointer.panning ? "grabbing" : (state.tool === "select" ? "grab" : "crosshair");
  }

  function handleMapUp(event) {
    const shouldClick = !pointer.moved && event.button === 0 && !event.shiftKey;
    pointer.down = false;
    pointer.panning = false;
    pointer.button = -1;
    canvas.style.cursor = state.tool === "select" ? "grab" : "crosshair";
    if (shouldClick) handleMapClick(event);
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    view.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(rect.width * view.dpr));
    canvas.height = Math.max(1, Math.round(rect.height * view.dpr));
    if (!view.initialized) {
      view.initialized = true;
      fitView();
    } else {
      updateScaleLimits();
      view.scale = clamp(view.scale, view.minScale, view.maxScale);
      constrainView();
    }
  }

  function mapDimensionsKm() {
    const centerLat = (MAP.bounds.north + MAP.bounds.south) / 2;
    return {
      width: (MAP.bounds.east - MAP.bounds.west) * 111.32 * Math.cos(centerLat * Math.PI / 180),
      height: (MAP.bounds.north - MAP.bounds.south) * 110.57
    };
  }

  function updateScaleLimits() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height || !WORLD.width || !WORLD.height) return;
    const geo = mapDimensionsKm();
    const fitScale = Math.min(rect.width / WORLD.width, rect.height / WORLD.height) * 0.94;
    if (MAP.fitBoundsAtFull) {
      view.minScale = fitScale;
      const baseMaxScale = Math.sqrt(
        (rect.width * rect.height * geo.width * geo.height) /
        (WORLD.width * WORLD.height)
      );
      view.maxScale = baseMaxScale;
      return;
    }
    const targetArea = Number(MAP.maxVisibleAreaKm2);
    view.minScale = Number.isFinite(targetArea) && targetArea > 0
      ? Math.sqrt(
        (rect.width * rect.height * geo.width * geo.height) /
        (WORLD.width * WORLD.height * targetArea)
      )
      : fitScale;
    const baseMaxScale = Math.sqrt(
      (rect.width * rect.height * geo.width * geo.height) /
      (WORLD.width * WORLD.height)
    );
    view.maxScale = baseMaxScale;
  }

  function scaleForVisibleArea(areaKm2) {
    const rect = canvas.getBoundingClientRect();
    const geo = mapDimensionsKm();
    return clamp(
      Math.sqrt((rect.width * rect.height * geo.width * geo.height) / (WORLD.width * WORLD.height * areaKm2)),
      view.minScale,
      view.maxScale
    );
  }

  function visibleAreaKm2(scale = view.scale) {
    if (scale === frameAreaScale) return frameAreaValue;
    const width = canvas.width / Math.max(1, view.dpr);
    const height = canvas.height / Math.max(1, view.dpr);
    const geo = mapDimensionsKm();
    const left = clamp((0 - view.offsetX) / scale, 0, WORLD.width);
    const top = clamp((0 - view.offsetY) / scale, 0, WORLD.height);
    const right = clamp((width - view.offsetX) / scale, 0, WORLD.width);
    const bottom = clamp((height - view.offsetY) / scale, 0, WORLD.height);
    frameAreaScale = scale;
    frameAreaValue = Math.max(0, right - left) / WORLD.width * geo.width
      * Math.max(0, bottom - top) / WORLD.height * geo.height;
    return frameAreaValue;
  }

  function beginFrameMetrics() {
    frameAreaScale = NaN;
    frameAreaValue = 0;
    const width = canvas.width / Math.max(1, view.dpr);
    const height = canvas.height / Math.max(1, view.dpr);
    frameWorldBounds = {
      left: -view.offsetX / view.scale,
      top: -view.offsetY / view.scale,
      right: (width - view.offsetX) / view.scale,
      bottom: (height - view.offsetY) / view.scale,
    };
    visibleAreaKm2();
  }

  function isWorldPointVisible(x, y, padding = 80) {
    const bounds = frameWorldBounds;
    if (!bounds) return true;
    const worldPadding = padding / view.scale;
    return x >= bounds.left - worldPadding &&
      x <= bounds.right + worldPadding &&
      y >= bounds.top - worldPadding &&
      y <= bounds.bottom + worldPadding;
  }

  function shouldShowCongestionRings(area = visibleAreaKm2()) {
    return area <= 1_500;
  }

  function shouldShowStationNames(area = visibleAreaKm2()) {
    if (CITY_ID === "quanzhou") return area <= 6_000;
    return area <= 3_000;
  }

  function isInsideQuanzhouStationModeBox(item) {
    const lon = Number(item?.lon);
    const lat = Number(item?.lat);
    return Number.isFinite(lon) &&
      Number.isFinite(lat) &&
      lon >= QUANZHOU_STATION_MODE_BOX.west &&
      lon <= QUANZHOU_STATION_MODE_BOX.east &&
      lat >= QUANZHOU_STATION_MODE_BOX.south &&
      lat <= QUANZHOU_STATION_MODE_BOX.north;
  }

  function quanzhouStationModeCandidateDot(candidate, area) {
    const demand = Number(candidate.demand) || 0;
    const inBox = isInsideQuanzhouStationModeBox(candidate);
    if (area < 1_000) return true;
    if (area < 2_000) return true;
    if (area < 4_500) return inBox ? demand > 1.5 : true;
    if (area < 8_000) return inBox ? demand > 1.8 : true;
    if (area <= 13_000) {
      return inBox ? demand > 2.2 : demand > 1.2 || demand < 0.8;
    }
    return demand > 2.7;
  }

  function quanzhouStationModeCandidateName(candidate, area) {
    const demand = Number(candidate.demand) || 0;
    const inBox = isInsideQuanzhouStationModeBox(candidate);
    if (area < 1_000) return true;
    if (area < 2_000) {
      return inBox ? demand > 1.5 : demand > 0;
    }
    if (area < 4_500) {
      return inBox ? demand > 1.8 : area < 3_000 || demand > 1.8;
    }
    if (area < 8_000) {
      return inBox ? demand > 2.2 : demand > 1.2 || demand < 0.8;
    }
    if (area <= 13_000) {
      return inBox ? demand > 2.5 : demand > 1.5 || demand < 0.8;
    }
    return false;
  }

  function shouldShowCandidateDot(candidate, area = visibleAreaKm2(), zoomRatio = view.scale / view.minScale) {
    if (CITY_ID === "hongkong") return true;
    if (CITY_ID === "quanzhou" && state.tool === "station") {
      if (area > 13_000) return false;
      return quanzhouStationModeCandidateDot(candidate, area);
    }
    if (CITY_RUNTIME?.id === "quanzhou") {
      if (area < 3_000) return true;
      if (area < 6_000) return true;
      if (area < 9_500) return candidate.demand > 1.2 || candidate.demand < 1;
      if (area < 13_000) return candidate.demand > 1.7 || candidate.demand < 1;
      if (area <= 18_000) return candidate.demand > 2.2;
      return false;
    }
    if (area < 600) return true;
    if (area < 900) return true;
    if (area < 1_300) return candidate.demand > 1.2 || candidate.demand < 1;
    if (area < 2_000) return candidate.demand > 1.7 || candidate.demand < 1;
    if (area <= 3_000) return candidate.demand > 2.2;
    return false;
  }

  function shouldShowCandidateName(candidate, area = visibleAreaKm2()) {
    if (CITY_ID === "hongkong") return true;
    if (CITY_ID === "quanzhou" && state.tool === "station") {
      if (area > 13_000) return false;
      return quanzhouStationModeCandidateName(candidate, area);
    }
    if (CITY_RUNTIME?.id === "quanzhou") {
      if (area < 3_000) return true;
      if (area < 6_000) return candidate.demand > 1.8;
      if (area < 13_000) return candidate.demand < 1;
      return false;
    }
    if (area < 600) return true;
    if (area < 900) {
      const district = String(candidate.district || "").replace(/区$/, "");
      if (candidate.demand > 1.8) return true;
      if (["花都", "从化", "南沙", "番禺", "增城"].includes(district)) return true;
      if (district === "白云" && candidate.lat > 23.2376) return true;
      if (district === "黄埔" && candidate.lat > 23.1249) return true;
      if (district === "天河" && candidate.lat > 23.1712) return true;
      return false;
    }
    if (area < 2_000) return candidate.demand < 1;
    return false;
  }

  function isGenericRiverIsland(name) {
    return /河心陆块$/.test(String(name || ""));
  }

  function updateViewHud() {
    if (!dom.viewScaleLabel) return;
    if (view.scale <= view.minScale * 1.015) {
      dom.viewScaleLabel.textContent = "全图视野";
      return;
    }
    const area = visibleAreaKm2();
    const precision = area < 10 ? 2 : area < 100 ? 1 : 0;
    dom.viewScaleLabel.textContent = `当前视野 ${area.toFixed(precision)} km²`;
  }

  function constrainView() {
    const rect = canvas.getBoundingClientRect();
    const scaledWidth = WORLD.width * view.scale;
    const scaledHeight = WORLD.height * view.scale;
    const center = Array.isArray(MAP.initialCenter)
      ? projectPoint(MAP.initialCenter)
      : { x: WORLD.width / 2, y: WORLD.height / 2 };
    const northAnchored = Number.isFinite(Number(MAP.initialNorth));
    if (view.scale <= view.minScale * 1.000001) {
      view.offsetX = rect.width / 2 - center.x * view.scale;
      view.offsetY = northAnchored
        ? -projectLat(Number(MAP.initialNorth)) * view.scale
        : rect.height / 2 - center.y * view.scale;
      return;
    }
    if (MAP.lockPanToFullView) {
      const halfWidth = rect.width / (2 * view.minScale);
      const halfHeight = rect.height / (2 * view.minScale);
      const fullLeft = center.x - halfWidth;
      const fullRight = center.x + halfWidth;
      const fullTop = northAnchored
        ? projectLat(Number(MAP.initialNorth))
        : center.y - halfHeight;
      const fullBottom = fullTop + 2 * halfHeight;
      view.offsetX = clamp(
        view.offsetX,
        rect.width - fullRight * view.scale,
        -fullLeft * view.scale
      );
      view.offsetY = clamp(
        view.offsetY,
        rect.height - fullBottom * view.scale,
        -fullTop * view.scale
      );
      return;
    }
    view.offsetX = scaledWidth <= rect.width
      ? (rect.width - scaledWidth) / 2
      : clamp(view.offsetX, rect.width - scaledWidth, 0);
    view.offsetY = scaledHeight <= rect.height
      ? (rect.height - scaledHeight) / 2
      : clamp(view.offsetY, rect.height - scaledHeight, 0);
  }

  function fitView() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height || !WORLD.width || !WORLD.height) return;
    updateScaleLimits();
    view.scale = view.minScale;
    const center = Array.isArray(MAP.initialCenter)
      ? projectPoint(MAP.initialCenter)
      : { x: WORLD.width / 2, y: WORLD.height / 2 };
    view.offsetX = rect.width / 2 - center.x * view.scale;
    view.offsetY = Number.isFinite(Number(MAP.initialNorth))
      ? -projectLat(Number(MAP.initialNorth)) * view.scale
      : rect.height / 2 - center.y * view.scale;
    constrainView();
    updateViewHud();
  }

  function zoomAt(factor, screenX, screenY) {
    const rect = canvas.getBoundingClientRect();
    const anchorX = screenX - rect.left;
    const anchorY = screenY - rect.top;
    const worldX = (anchorX - view.offsetX) / view.scale;
    const worldY = (anchorY - view.offsetY) / view.scale;
    updateScaleLimits();
    view.scale = clamp(view.scale * factor, view.minScale, view.maxScale);
    view.offsetX = anchorX - worldX * view.scale;
    view.offsetY = anchorY - worldY * view.scale;
    mapLayerInteractionUntil = performance.now() + 360;
    constrainView();
    labelSuppressedUntil = performance.now() + 130;
    updateViewHud();
  }

  function zoomBy(factor) {
    const rect = canvas.getBoundingClientRect();
    zoomAt(factor, rect.left + rect.width / 2, rect.top + rect.height / 2);
  }

  function panBy(dx, dy) {
    view.offsetX += dx;
    view.offsetY += dy;
    frameAreaScale = NaN;
    mapLayerInteractionUntil = performance.now() + 360;
    constrainView();
    labelSuppressedUntil = performance.now() + 90;
    updateViewHud();
  }

  function focusStation(station, zoomIn = false) {
    if (!station) return;
    const rect = canvas.getBoundingClientRect();
    if (zoomIn) {
      const targetScale = Math.max(view.minScale * 8, Math.min(view.maxScale, view.minScale * 12));
      view.scale = Math.max(view.scale, targetScale);
    }
    view.offsetX = rect.width / 2 - station.x * view.scale;
    view.offsetY = rect.height / 2 - station.y * view.scale;
    constrainView();
    updateViewHud();
  }

  function pathFromPoints(points) {
    if (!points.length) return;
    const first = projectPoint(points[0]);
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < points.length; i += 1) {
      const point = projectPoint(points[i]);
      ctx.lineTo(point.x, point.y);
    }
  }

  function drawMapBackground(includeLabels = true) {
    const visibleLeft = -view.offsetX / view.scale;
    const visibleTop = -view.offsetY / view.scale;
    const visibleZoomWidth = (canvas.clientWidth || canvas.width / view.dpr) / view.scale;
    const visibleZoomHeight = (canvas.clientHeight || canvas.height / view.dpr) / view.scale;
    const overscanWorld = MAP_CACHE_MARGIN_CSS / Math.max(0.0001, view.scale);
    ctx.fillStyle = MAP.backgroundColor || "#D5D9D6";
    ctx.fillRect(
      visibleLeft - overscanWorld,
      visibleTop - overscanWorld,
      visibleZoomWidth + overscanWorld * 2,
      visibleZoomHeight + overscanWorld * 2,
    );
    drawMapGraticule();
    drawSeaAreas();
    drawCoastLandAreas();
    drawDistrictShapes();
    drawWaterAreas("base");
    drawLandIslands();
    drawWaterAreas("overlay");
    drawParkShapes();
    drawRoadNetwork();
    drawRiverNetwork();
    if (includeLabels) drawMapLabels();
  }

  function polygonPath(points) {
    if (!points?.length) return;
    const first = projectPoint(points[0]);
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (let index = 1; index < points.length; index += 1) {
      const point = projectPoint(points[index]);
      ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
  }

  function createWorldRingPath(points) {
    const path = new Path2D();
    if (!points?.length) return path;
    const first = projectPoint(points[0]);
    path.moveTo(first.x, first.y);
    for (let index = 1; index < points.length; index += 1) {
      const point = projectPoint(points[index]);
      path.lineTo(point.x, point.y);
    }
    path.closePath();
    return path;
  }

  function cachedPolygonPaths(owner) {
    const cached = mapPathCache.get(owner);
    if (cached) return cached;
    const outer = createWorldRingPath(owner.points);
    const full = new Path2D();
    full.addPath(outer);
    for (const hole of owner.holes || []) full.addPath(createWorldRingPath(hole));
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const position of owner.points || []) {
      const point = projectPoint(position);
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }
    const paths = { outer, full, bounds: { minX, minY, maxX, maxY } };
    mapPathCache.set(owner, paths);
    cachedMapPathCount += 1;
    return paths;
  }

  function mapPathIsVisible(paths, minimumPixels = 0.35) {
    const bounds = paths.bounds;
    if (!Number.isFinite(bounds.minX)) return false;
    const left = view.offsetX + bounds.minX * view.scale;
    const right = view.offsetX + bounds.maxX * view.scale;
    const top = view.offsetY + bounds.minY * view.scale;
    const bottom = view.offsetY + bounds.maxY * view.scale;
    const width = canvas.clientWidth || canvas.width / view.dpr;
    const height = canvas.clientHeight || canvas.height / view.dpr;
    const margin = MAP_CACHE_MARGIN_CSS;
    return right >= -margin && left <= width + margin &&
      bottom >= -margin && top <= height + margin &&
      Math.max(right - left, bottom - top) >= minimumPixels;
  }

  function drawMapGraticule() {
    const k = 1 / view.scale;
    const west = Math.floor((MAP.bounds?.west ?? 112.9) * 10) / 10;
    const east = Math.ceil((MAP.bounds?.east ?? 114.1) * 10) / 10;
    const south = Math.floor((MAP.bounds?.south ?? 22.5) * 10) / 10;
    const north = Math.ceil((MAP.bounds?.north ?? 24.0) * 10) / 10;
    ctx.save();
    ctx.strokeStyle = "rgba(92,112,108,0.055)";
    ctx.lineWidth = 0.65 * k;
    ctx.setLineDash([2 * k, 9 * k]);
    for (let lon = west; lon <= east; lon += 0.1) {
      const x = projectLon(lon);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD.height);
      ctx.stroke();
    }
    for (let lat = south; lat <= north; lat += 0.1) {
      const y = projectLat(lat);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD.width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWaterBodies() {
    for (const body of MAP.waterBodies || []) {
      polygonPath(body.points);
      ctx.fillStyle = body.color || "#C9E7E8";
      ctx.fill();
      ctx.strokeStyle = "rgba(96,157,162,0.24)";
      ctx.lineWidth = 1.2 / view.scale;
      ctx.stroke();
    }
  }

  function tracePolygon(points) {
    if (!points?.length) return;
    const first = projectPoint(points[0]);
    ctx.moveTo(first.x, first.y);
    for (let index = 1; index < points.length; index += 1) {
      const point = projectPoint(points[index]);
      ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
  }

  function drawSeaAreas() {
    for (const area of MAP.seaAreas || []) {
      const paths = cachedPolygonPaths(area);
      if (!mapPathIsVisible(paths, 1)) continue;
      ctx.fillStyle = area.color || "#70C1D3";
      ctx.fill(paths.full, "evenodd");

      ctx.strokeStyle = "rgba(48,134,154,0.38)";
      ctx.lineWidth = 1.15 / view.scale;
      ctx.stroke(paths.full);
    }
  }

  function drawCoastLandAreas() {
    for (const area of MAP.coastLandAreas || []) {
      const paths = cachedPolygonPaths(area);
      if (!mapPathIsVisible(paths)) continue;
      ctx.fillStyle = area.color || "#D5D9D6";
      ctx.fill(paths.outer);
      if (!MAP.hideCoastLandBorders) {
        ctx.strokeStyle = "rgba(92,109,108,0.24)";
        ctx.lineWidth = 0.9 / view.scale;
        ctx.stroke(paths.outer);
      }
    }
  }

  function pointInPolygon(point, polygon) {
    let inside = false;
    for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index++) {
      const [x, y] = polygon[index];
      const [previousX, previousY] = polygon[previous];
      if (
        y > point[1] !== previousY > point[1] &&
        point[0] < ((previousX - x) * (point[1] - y)) / (previousY - y) + x
      ) {
        inside = !inside;
      }
    }
    return inside;
  }

  function waterAreaBelongsToIslandOverlay(area) {
    if (area.overlayAboveIslands != null) return area.overlayAboveIslands;
    if (waterOverlayCache.has(area)) return waterOverlayCache.get(area);
    const stride = Math.max(1, Math.ceil(area.points.length / 48));
    const samplePoints = area.points.filter((_, index) => index % stride === 0);
    const nested = (MAP.landIslands || []).some(
      (island) => {
        const insideCount = samplePoints.filter(
          (point) => pointInPolygon(point, island.points) &&
            !(island.holes || []).some((hole) => pointInPolygon(point, hole)),
        ).length;
        return samplePoints.length > 0 && insideCount / samplePoints.length >= 0.9;
      },
    );
    waterOverlayCache.set(area, nested);
    return nested;
  }

  function drawWaterAreas(layer = "base") {
    for (const area of MAP.waterAreas || []) {
      const paths = cachedPolygonPaths(area);
      if (!mapPathIsVisible(paths)) continue;
      const overlay = waterAreaBelongsToIslandOverlay(area);
      if ((layer === "base" && overlay) || (layer === "overlay" && !overlay)) continue;
      ctx.fillStyle = area.color || "#84CAD5";
      ctx.fill(paths.full, "evenodd");

      if (MAP.hideWaterBorders || area.stroke === false) continue;
      ctx.strokeStyle = area.color || "#84CAD5";
      ctx.lineWidth = 1.25 / view.scale;
      ctx.stroke(paths.outer);

      ctx.strokeStyle = "rgba(74,158,171,0.42)";
      ctx.lineWidth = 1.15 / view.scale;
      ctx.stroke(paths.outer);
    }
  }

  function drawLandIslands() {
    const zoomRatio = view.scale / view.minScale;
    const k = 1 / view.scale;
    for (const island of MAP.landIslands || []) {
      const paths = cachedPolygonPaths(island);
      if (!mapPathIsVisible(paths)) continue;
      const districtColor = island.district
        ? MAP.districts.find((district) => district.name === island.district)?.color
        : null;
      ctx.fillStyle = districtColor || island.color || "#DDD7C4";
      ctx.fill(paths.full, "evenodd");
      if (!MAP.hideWaterBorders && island.stroke !== false) {
        ctx.strokeStyle = "rgba(50,105,99,0.56)";
        ctx.lineWidth = 1.6 / view.scale;
        ctx.stroke(paths.outer);
      }
      const namedIsland = ["官洲岛", "二沙岛", "海心沙"].includes(island.name);
      const placeholderIslandLabel = CITY_ID === "nanchang" &&
        /^(?:岛\d+|未命名水面)/.test(String(island.name || ""));
      if (
        !isGenericRiverIsland(island.name) &&
        !placeholderIslandLabel &&
        (zoomRatio > 3.2 || (namedIsland && zoomRatio > 1.35)) &&
        island.name &&
        island.points.length >= 8
      ) {
        const center = island.points.reduce(
          (sum, point) => [sum[0] + point[0], sum[1] + point[1]],
          [0, 0],
        ).map((value) => value / island.points.length);
        const point = projectPoint(center);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${8 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(47,72,69,0.78)";
        ctx.fillText(displayText(island.name === "官洲岛" ? "官洲" : island.name), point.x, point.y);
        ctx.restore();
      }
    }
  }

  function drawDistrictShapes() {
    for (const district of MAP.districts) {
      const paths = cachedPolygonPaths(district);
      if (!mapPathIsVisible(paths, 1)) continue;
      const lockedMacau = IS_ZHUHAI_MACAU &&
        !state.macauUnlocked &&
        district.region === "macau";
      ctx.fillStyle = lockedMacau ? "#4B5051" : district.color;
      ctx.fill(paths.full, "evenodd");

      ctx.strokeStyle = lockedMacau ? "#3A3F40" : district.color;
      ctx.lineWidth = 1.4 / view.scale;
      ctx.stroke(paths.full);

      ctx.strokeStyle = "rgba(92,103,97,0.30)";
      ctx.lineWidth = 1.15 / view.scale;
      ctx.stroke(paths.full);
    }
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.restore();
  }

  function drawParkShapes() {
    for (const park of MAP.parks || []) {
      const paths = cachedPolygonPaths(park);
      if (!mapPathIsVisible(paths)) continue;
      ctx.fillStyle = park.color || "#C1DAB1";
      ctx.fill(paths.full, "evenodd");
      if (park.name === "梅岭") {
        ctx.save();
        ctx.clip(paths.full, "evenodd");
        for (const district of MAP.districts) {
          const districtPaths = cachedPolygonPaths(district);
          if (!mapPathIsVisible(districtPaths, 1)) continue;
          ctx.strokeStyle = district.color;
          ctx.lineWidth = 1.4 / view.scale;
          ctx.stroke(districtPaths.full);
          ctx.strokeStyle = "rgba(92,103,97,0.30)";
          ctx.lineWidth = 1.15 / view.scale;
          ctx.stroke(districtPaths.full);
        }
        ctx.restore();
      }
      ctx.strokeStyle = "rgba(69,116,77,0.20)";
      ctx.lineWidth = 0.9 / view.scale;
      ctx.stroke(paths.full);
    }
  }

  function drawRoadNetwork() {
    const k = 1 / view.scale;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const road of MAP.roads || []) {
      pathFromPoints(road);
      ctx.strokeStyle = "rgba(255,250,237,0.75)";
      ctx.lineWidth = 3.2 * k;
      ctx.stroke();
      ctx.strokeStyle = "rgba(169,151,126,0.34)";
      ctx.lineWidth = 1.25 * k;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRiverNetwork() {
    for (const river of MAP.rivers || []) {
      pathFromPoints(river.points);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(223,242,241,0.94)";
      ctx.lineWidth = river.width * 1.28;
      ctx.stroke();
      ctx.strokeStyle = "#90CED2";
      ctx.lineWidth = river.width;
      ctx.stroke();
      ctx.strokeStyle = "rgba(83,174,183,0.34)";
      ctx.lineWidth = Math.max(0.9 / view.scale, river.width * 0.18);
      ctx.stroke();
    }
  }

  function drawMapLabels() {
    if (performance.now() < labelSuppressedUntil) return;
    const k = 1 / view.scale;
    const zoomRatio = view.scale / view.minScale;
    const visibleArea = visibleAreaKm2();
    const isQuanzhou = CITY_RUNTIME?.id === "quanzhou";
    const isHongKong = CITY_RUNTIME?.id === "hongkong";
    const isWuhan = CITY_RUNTIME?.id === "wuhan";
    const isZhuhaiMacau = CITY_RUNTIME?.id === "zhuhai-macau";
    const isNanchang = CITY_RUNTIME?.id === "nanchang";
    const hideCentralDistrictLabels = isQuanzhou && visibleArea > 30000;
    const hideCityLabel = isQuanzhou && visibleArea < 30000;
    const aggregateKowloon = isHongKong && visibleArea > 1800;
    const aggregateWuhanCore = isWuhan && visibleArea > 10_000;
    const showNanchangMainLabel = isNanchang && visibleArea > 6_000;
    const showNanchangXinjianLabel = isNanchang && visibleArea < 8_000;
    const macauUnlocked = !isMacauLocked();
    const macauOverview = isZhuhaiMacau && macauUnlocked && visibleArea > 2_000;
    const macauMidDetail = isZhuhaiMacau && macauUnlocked && visibleArea >= 250 && visibleArea <= 2_000;
    const macauFullDetail = isZhuhaiMacau && macauUnlocked && visibleArea < 250;
    const nanchangCoreDistrictNames = new Set(["红谷滩", "东湖", "西湖", "青山湖"]);
    const macauPeninsulaDistrictNames = new Set([
      "花地玛堂区", "花王堂区", "望德堂区", "大堂区", "风顺堂区",
    ]);
    const macauOuterDistrictNames = new Set([
      "嘉模堂区", "圣方济各堂区", "路凼填海区",
    ]);
    const kowloonDistrictNames = new Set([
      "九龙城区",
      "观塘区",
      "深水埗区",
      "黄大仙区",
      "油尖旺区",
    ]);
    const showYuexiuLabel = zoomRatio >= 4.5;
    if (zoomRatio < 7) {
      const centralNames = new Set(["荔湾", "越秀", "天河", "海珠"]);
      const visibleDistrictLabels = (zoomRatio < 2.2
        ? DISTRICT_GOVERNMENT_LABELS.filter((district) => !centralNames.has(district.text))
        : DISTRICT_GOVERNMENT_LABELS.filter((district) =>
          !centralNames.has(district.text) || district.text !== "越秀" || showYuexiuLabel
        )).filter((district) =>
          macauUnlocked ||
          (district.region !== "macau" && !MACAU_DISTRICT_NAMES.has(district.text))
        );
      for (const district of visibleDistrictLabels) {
        if (aggregateKowloon && kowloonDistrictNames.has(district.text)) continue;
        if (showNanchangMainLabel && nanchangCoreDistrictNames.has(district.text)) continue;
        if (!showNanchangXinjianLabel && district.text === "新建") continue;
        if (
          macauOverview &&
          (macauPeninsulaDistrictNames.has(district.text) || macauOuterDistrictNames.has(district.text))
        ) continue;
        if (macauMidDetail && macauPeninsulaDistrictNames.has(district.text)) continue;
        if (
          aggregateWuhanCore &&
          ["硚口", "江汉", "江岸", "武昌"].includes(district.text)
        ) continue;
        if (
          hideCentralDistrictLabels &&
          ["鲤城", "丰泽", "台商投资区", "洛江"].includes(district.text)
        ) continue;
        const point = projectPoint([district.lon, district.lat]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${17 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.34)";
        ctx.fillText(displayText(district.text), point.x, point.y);
        ctx.restore();
      }
      if (aggregateKowloon) {
        const point = projectPoint([114.19, 22.32]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${17 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.34)";
        ctx.fillText(displayText("九龙"), point.x, point.y);
        ctx.restore();
      }
      if (aggregateWuhanCore) {
        const point = projectPoint([114.299735, 30.595354]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${19 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.36)";
        ctx.fillText(displayText("武汉主城区"), point.x, point.y);
        ctx.restore();
      }
      if (showNanchangMainLabel) {
        const point = projectPoint([115.879225, 28.686950]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${19 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.36)";
        ctx.fillText(displayText("南昌主城区"), point.x, point.y);
        ctx.restore();
      }
      if (macauOverview) {
        const point = projectPoint([113.537776, 22.190034]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${19 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.4)";
        ctx.fillText(displayText("澳门"), point.x, point.y);
        ctx.restore();
      } else if (macauMidDetail) {
        const point = projectPoint([113.537776, 22.190034]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${19 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.4)";
        ctx.fillText(displayText("澳门市区"), point.x, point.y);
        ctx.restore();
      }
      if (!showYuexiuLabel && !hideCityLabel && CITY_GOVERNMENT_LABEL) {
        const cityPoint = projectPoint([CITY_GOVERNMENT_LABEL.lon, CITY_GOVERNMENT_LABEL.lat]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${17 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.34)";
        ctx.fillText(displayText(CITY_GOVERNMENT_LABEL.text), cityPoint.x, cityPoint.y);
        ctx.restore();
      }
      for (const park of (MAP.parks || []).filter((item) => item.labelSize)) {
        if (
          park.name === "梅岭" &&
          (!isNanchang || visibleArea >= 7_000)
        ) continue;
        if (park.name === "白云山" && (!CITY_ID || CITY_ID !== "guangzhou" || visibleArea >= 1_000)) {
          continue;
        }
        const center = park.points.reduce(
          (sum, point) => [sum[0] + point[0], sum[1] + point[1]],
          [0, 0],
        );
        const point = projectPoint([center[0] / park.points.length, center[1] / park.points.length]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const parkLabelScale = park.name === "梅岭"
          ? 0.7
          : park.name === "白云山"
            ? 0.85
            : 1;
        ctx.font = `700 ${17 * parkLabelScale * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(49, 99, 58, 0.72)";
        ctx.fillText(displayText(park.name), point.x, point.y);
        ctx.restore();
      }
    }
    if (isWuhan && zoomRatio >= 7) {
      if (aggregateWuhanCore) {
        const point = projectPoint([114.299735, 30.595354]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${19 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.36)";
        ctx.fillText(displayText("武汉主城区"), point.x, point.y);
        ctx.restore();
      } else {
        for (const districtName of ["硚口", "江汉", "江岸", "武昌"]) {
          const district = DISTRICT_GOVERNMENT_LABELS.find((item) => item.text === districtName);
          if (!district) continue;
          const point = projectPoint([district.lon, district.lat]);
          ctx.save();
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `700 ${17 * k}px "Microsoft YaHei UI", sans-serif`;
          ctx.fillStyle = "rgba(70,83,78,0.34)";
          ctx.fillText(displayText(district.text), point.x, point.y);
          ctx.restore();
        }
      }
    }
    if (isZhuhaiMacau && macauUnlocked && zoomRatio >= 7) {
      const districtNames = macauFullDetail
        ? [...macauPeninsulaDistrictNames, ...macauOuterDistrictNames]
        : macauMidDetail
          ? [...macauOuterDistrictNames]
          : [];
      for (const districtName of districtNames) {
        const district = DISTRICT_GOVERNMENT_LABELS.find((item) => item.text === districtName);
        if (!district) continue;
        const point = projectPoint([district.lon, district.lat]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${17 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.34)";
        ctx.fillText(displayText(district.text), point.x, point.y);
        ctx.restore();
      }
      if (macauOverview || macauMidDetail) {
        const point = projectPoint([113.537776, 22.190034]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${19 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.4)";
        ctx.fillText(displayText(macauOverview ? "澳门" : "澳门市区"), point.x, point.y);
        ctx.restore();
      }
    }
    if (isNanchang && zoomRatio >= 7) {
      for (const district of DISTRICT_GOVERNMENT_LABELS) {
        if (showNanchangMainLabel && nanchangCoreDistrictNames.has(district.text)) continue;
        if (!showNanchangXinjianLabel && district.text === "新建") continue;
        const point = projectPoint([district.lon, district.lat]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${17 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.34)";
        ctx.fillText(displayText(district.text), point.x, point.y);
        ctx.restore();
      }
      if (showNanchangMainLabel) {
        const point = projectPoint([115.879225, 28.686950]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${19 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(70,83,78,0.36)";
        ctx.fillText(displayText("南昌主城区"), point.x, point.y);
        ctx.restore();
      }
      if (visibleArea < 7_000) {
        const park = (MAP.parks || []).find((item) => item.name === "梅岭" && item.labelSize);
        if (park?.points?.length) {
          const center = park.points.reduce(
            (sum, point) => [sum[0] + point[0], sum[1] + point[1]],
            [0, 0],
          );
          const point = projectPoint([
            center[0] / park.points.length,
            center[1] / park.points.length,
          ]);
          ctx.save();
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = `700 ${17 * 0.7 * k}px "Microsoft YaHei UI", sans-serif`;
          ctx.fillStyle = "rgba(49, 99, 58, 0.72)";
          ctx.fillText(displayText("梅岭"), point.x, point.y);
          ctx.restore();
        }
      }
    }
    if (CITY_ID === "guangzhou" && zoomRatio >= 7 && visibleArea < 1_000) {
      const park = (MAP.parks || []).find((item) => item.name === "白云山" && item.labelSize);
      if (park?.points?.length) {
        const center = park.points.reduce(
          (sum, point) => [sum[0] + point[0], sum[1] + point[1]],
          [0, 0],
        );
        const point = projectPoint([
          center[0] / park.points.length,
          center[1] / park.points.length,
        ]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 ${17 * 0.85 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(49, 99, 58, 0.72)";
        ctx.fillText(displayText("白云山"), point.x, point.y);
        ctx.restore();
      }
    }
    for (const label of MAP.externalLabels || []) {
      const point = projectPoint([label.lon, label.lat]);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 ${11 * k}px "Microsoft YaHei UI", sans-serif`;
      ctx.fillStyle = "rgba(102,111,108,0.32)";
      ctx.fillText(displayText(label.text), point.x, point.y);
      ctx.restore();
    }
    for (const label of MAP.waterLabels || []) {
      if (CITY_ID === "nanchang" && /^未命名水面/.test(String(label.text || ""))) continue;
      if (CITY_ID === "nanchang" && visibleArea >= 7_000) continue;
      if (
        CITY_ID === "nanchang"
          ? label.kind !== "large" && visibleArea >= 800
          : label.kind === "large" ? visibleArea >= 3000 : visibleArea >= 800
      ) continue;
      const point = projectPoint([label.lon, label.lat]);
      const margin = 80 * k;
      if (
        point.x < -margin ||
        point.y < -margin ||
        point.x > (canvas.clientWidth || canvas.width / view.dpr) + margin ||
        point.y > (canvas.clientHeight || canvas.height / view.dpr) + margin
      ) continue;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${8 * k}px "Microsoft YaHei UI", sans-serif`;
      ctx.fillStyle = "rgba(47,72,69,0.64)";
      ctx.fillText(displayText(label.text), point.x, point.y);
      ctx.restore();
    }
    if (zoomRatio > 3.2) {
      for (const park of (MAP.parks || []).filter((item) => item.name && !item.labelSize)) {
        const center = park.points.reduce((acc, point) => [acc[0] + point[0], acc[1] + point[1]], [0, 0]);
        const point = projectPoint([center[0] / park.points.length, center[1] / park.points.length]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `600 ${9 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(58,105,70,0.48)";
        ctx.fillText(displayText(park.name), point.x, point.y);
        ctx.restore();
      }
      for (const [text, lon, lat] of LOCAL_MAP_LABELS) {
        const point = projectPoint([lon, lat]);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `600 ${8.5 * k}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillStyle = "rgba(96,91,79,0.44)";
        ctx.fillText(displayText(text), point.x, point.y);
        ctx.restore();
      }
    }
  }

  function drawNeighborhoodTexture() {
    let seed = 4231;
    function random() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    ctx.fillStyle = "rgba(122,128,104,0.075)";
    for (let i = 0; i < 180; i += 1) {
      const x = 45 + random() * 1510;
      const y = 50 + random() * 850;
      const w = 8 + random() * 20;
      const h = 6 + random() * 15;
      ctx.beginPath();
      roundedRectPath(x, y, w, h, 2);
      ctx.fill();
    }
  }

  function drawRoadRings() {
    const rings = [
      [
        [113.215, 23.158], [113.267, 23.170], [113.330, 23.157],
        [113.380, 23.141], [113.379, 23.101], [113.358, 23.074],
        [113.312, 23.063], [113.262, 23.077], [113.229, 23.099],
        [113.205, 23.124]
      ],
      [
        [113.252, 23.147], [113.290, 23.150], [113.337, 23.141],
        [113.350, 23.120], [113.333, 23.089], [113.292, 23.074],
        [113.257, 23.094], [113.244, 23.119]
      ]
    ];
    for (const ring of rings) {
      pathFromPoints(ring);
      ctx.closePath();
      ctx.strokeStyle = "rgba(233,210,184,0.68)";
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,252,240,0.93)";
      ctx.lineWidth = 9;
      ctx.stroke();
    }
  }

  function drawRiver(points, outerWidth, innerWidth) {
    pathFromPoints(points);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(231,245,235,0.95)";
    ctx.lineWidth = outerWidth + 10;
    ctx.stroke();
    ctx.strokeStyle = "#8FCED0";
    ctx.lineWidth = outerWidth;
    ctx.stroke();
    ctx.strokeStyle = "#79C2C6";
    ctx.lineWidth = innerWidth;
    ctx.stroke();
    ctx.setLineDash([2, 18]);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawTrees() {
    const parkTrees = [
      [113.256, 23.181, 0.9], [113.268, 23.188, 1.1], [113.280, 23.176, 0.8],
      [113.292, 23.190, 1.0], [113.303, 23.181, 0.8], [113.261, 23.143, 0.55],
      [113.265, 23.146, 0.55], [113.365, 23.124, 0.55], [113.372, 23.119, 0.5],
      [113.329, 23.075, 0.55], [113.337, 23.079, 0.5], [113.396, 23.053, 0.7],
      [113.402, 23.055, 0.65]
    ];
    for (const [lon, lat, scale] of parkTrees) {
      const point = projectPoint([lon, lat]);
      ctx.fillStyle = "rgba(74,115,73,0.35)";
      ctx.beginPath();
      ctx.arc(point.x, point.y, 8 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,240,0.5)";
      ctx.beginPath();
      ctx.arc(point.x - 2 * scale, point.y - 2 * scale, 3 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawLandmarks() {
    const tower = projectPoint([113.324, 23.106]);
    ctx.strokeStyle = "rgba(66,91,96,0.6)";
    ctx.fillStyle = "rgba(255,253,244,0.78)";
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(tower.x, tower.y - 40);
    ctx.lineTo(tower.x - 4, tower.y + 2);
    ctx.lineTo(tower.x + 4, tower.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(tower.x, tower.y - 15, 10, 4, 0, 0, Math.PI * 2);
    ctx.stroke();

    const whiteSwan = projectPoint([113.237, 23.108]);
    ctx.fillStyle = "rgba(255,253,240,0.72)";
    ctx.strokeStyle = "rgba(110,123,112,0.28)";
    ctx.beginPath();
    ctx.ellipse(whiteSwan.x, whiteSwan.y, 18, 9, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const chen = projectPoint([113.246, 23.124]);
    ctx.strokeStyle = "rgba(118,104,82,0.38)";
    ctx.lineWidth = 1.3;
    ctx.strokeRect(chen.x - 9, chen.y - 7, 18, 12);
    ctx.beginPath();
    ctx.moveTo(chen.x - 12, chen.y - 7);
    ctx.lineTo(chen.x, chen.y - 14);
    ctx.lineTo(chen.x + 12, chen.y - 7);
    ctx.stroke();
  }

  function drawDistrictLabels() {
    for (const district of MAP.districts) {
      const point = projectPoint(district.label);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = '600 28px "STZhongsong", "Microsoft YaHei UI", serif';
      ctx.fillStyle = "rgba(84,99,91,0.23)";
      ctx.fillText(displayText(district.name), point.x, point.y);
      ctx.restore();
    }
    for (const label of MAP.labels) {
      const point = projectPoint([label.lon, label.lat]);
      ctx.save();
      ctx.translate(point.x, point.y);
      ctx.rotate(label.rotate || 0);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 ${label.size}px "Microsoft YaHei UI", sans-serif`;
      ctx.fillStyle = label.color;
      ctx.fillText(displayText(label.text), 0, 0);
      ctx.restore();
    }
  }

  function drawCandidates() {
    if (state.tool !== "station" && state.tool !== "line") return;
    if (performance.now() < labelSuppressedUntil) return;
    const k = 1 / view.scale;
    const zoomRatio = view.scale / view.minScale;
    const area = visibleAreaKm2();
    if (CITY_ID === "quanzhou" && state.tool !== "station" && area > 14_000) return;
    const labels = [];
    const showStationNames = (
      CITY_ID === "hongkong" ||
      (CITY_ID === "quanzhou" && state.tool === "station") ||
      shouldShowStationNames(area)
    ) && performance.now() >= labelSuppressedUntil;
    ctx.save();
    for (const candidate of CANDIDATES) {
      if (builtCandidateIds.has(candidate.id)) continue;
      if (isMacauCandidateHidden(candidate)) continue;
      if (!isWorldPointVisible(candidate.x, candidate.y)) continue;
      if (!shouldShowCandidateDot(candidate, area, zoomRatio)) continue;
      const hovered = candidate.id === hoverCandidateId;
      if (hovered && state.tool === "station") continue;
      const radius = (hovered ? 6.4 : 4.4) * k;
      ctx.beginPath();
      ctx.arc(candidate.x, candidate.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = hovered ? "rgba(33,48,57,0.94)" : "rgba(255,252,242,0.92)";
      ctx.fill();
      ctx.strokeStyle = hovered ? "#FFFDF7" : "rgba(65,91,91,0.72)";
      ctx.lineWidth = (hovered ? 2.2 : 1.5) * k;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(candidate.x, candidate.y, 1.45 * k, 0, Math.PI * 2);
      ctx.fillStyle = hovered ? "#FFFDF7" : "#5B7D79";
      ctx.fill();

      if (
        showStationNames &&
        shouldShowCandidateName(candidate, area)
      ) {
        labels.push({ candidate, hovered });
      }
    }
    ctx.restore();

    const occupied = [];
    labels.sort((a, b) => Number(b.hovered) - Number(a.hovered));
    for (const { candidate, hovered } of labels) {
      ctx.font = `600 ${(hovered ? 11 : 9.5) * k}px "Microsoft YaHei UI", sans-serif`;
      const labelText = displayText(candidate.name);
      const width = measureTextCached(labelText) + 11 * k;
      const box = { x: candidate.x + 8 * k, y: candidate.y - 15 * k, w: width, h: 14 * k };
      const collision = occupied.some((other) =>
        !(box.x + box.w < other.x || other.x + other.w < box.x ||
          box.y + box.h < other.y || other.y + other.h < box.y)
      );
      if (collision && !hovered && area >= 900) continue;
      occupied.push(box);
      ctx.fillStyle = hovered ? "rgba(33,48,57,0.94)" : "rgba(255,252,243,0.90)";
      ctx.beginPath();
      roundedRectPath(box.x, box.y, box.w, box.h, 4 * k);
      ctx.fill();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = hovered ? "#FFFDF7" : "#929A98";
      ctx.fillText(labelText, box.x + 5 * k, box.y + box.h / 2);
    }
  }

  function drawHoveredCandidateTopLayer() {
    if (state.tool !== "station" || !hoverCandidateId) return;
    if (performance.now() < labelSuppressedUntil) return;
    const candidate = CANDIDATES.find((item) => item.id === hoverCandidateId);
    if (
      !candidate ||
      builtCandidateIds.has(candidate.id) ||
      isMacauCandidateHidden(candidate) ||
      !isWorldPointVisible(candidate.x, candidate.y)
    ) return;
    const k = 1 / view.scale;
    const zoomRatio = view.scale / view.minScale;
    const area = visibleAreaKm2();
    if (!shouldShowCandidateDot(candidate, area, zoomRatio)) return;

    ctx.beginPath();
    ctx.arc(candidate.x, candidate.y, 6.4 * k, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(33,48,57,0.94)";
    ctx.fill();
    ctx.strokeStyle = "#FFFDF7";
    ctx.lineWidth = 2.2 * k;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(candidate.x, candidate.y, 1.45 * k, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFDF7";
    ctx.fill();

    const showStationNames = (
      CITY_ID === "hongkong" ||
      CITY_ID === "quanzhou" ||
      shouldShowStationNames(area)
    ) && performance.now() >= labelSuppressedUntil;
    if (!showStationNames || !shouldShowCandidateName(candidate, area)) return;
    const labelText = displayText(candidate.name);
    ctx.font = `600 ${11 * k}px "Microsoft YaHei UI", sans-serif`;
    const box = {
      x: candidate.x + 8 * k,
      y: candidate.y - 15 * k,
      w: measureTextCached(labelText) + 11 * k,
      h: 14 * k,
    };
    ctx.fillStyle = "rgba(33,48,57,0.94)";
    ctx.beginPath();
    roundedRectPath(box.x, box.y, box.w, box.h, 4 * k);
    ctx.fill();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#FFFDF7";
    ctx.fillText(labelText, box.x + 5 * k, box.y + box.h / 2);
  }

  function linePath(line, ids = line.stations, nodes = line?.nodes) {
    if (!ids?.length) return;
    const first = stationById(ids[0]);
    if (!first) return;
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < ids.length; i += 1) {
      const station = stationById(ids[i]);
      if (!station) continue;
      for (const node of (nodes || [])
        .filter((item) => item.afterIndex === i - 1)
        .sort((left, right) => (left.order || 0) - (right.order || 0))) {
        ctx.lineTo(node.x, node.y);
      }
      ctx.lineTo(station.x, station.y);
    }
    for (const node of (nodes || [])
      .filter((item) => item.afterIndex === ids.length - 1)
      .sort((left, right) => (left.order || 0) - (right.order || 0))) {
      ctx.lineTo(node.x, node.y);
    }
    if (line?.isLoop && ids.length >= 3) ctx.closePath();
  }

  function buildLineRenderPath(line) {
    const path = new Path2D();
    const stations = line.stations.map(stationById).filter(Boolean);
    if (stations.length < 2) return path;
    path.moveTo(stations[0].x, stations[0].y);
    for (let index = 1; index < stations.length; index += 1) {
      for (const node of (line.nodes || [])
        .filter((item) => item.afterIndex === index - 1)
        .sort((left, right) => (left.order || 0) - (right.order || 0))) {
        path.lineTo(node.x, node.y);
      }
      path.lineTo(stations[index].x, stations[index].y);
    }
    if (line.isLoop && stations.length >= 3) {
      for (const node of (line.nodes || [])
        .filter((item) => item.afterIndex === stations.length - 1)
        .sort((left, right) => (left.order || 0) - (right.order || 0))) {
        path.lineTo(node.x, node.y);
      }
      path.closePath();
    }
    return path;
  }

  function rebuildLineRenderPathCache() {
    lineRenderPathCache.clear();
    for (const line of state.lines) {
      lineRenderPathCache.set(line.id, buildLineRenderPath(line));
    }
  }

  function drawLines() {
    const k = 1 / view.scale;
    const emphasizedLineId = state.selected?.type === "line"
      ? state.selected.id
      : state.selected?.type === "train"
        ? state.selected.lineId
        : null;
    for (const line of state.lines) {
      if (line.stations.length < 2) continue;
      const selected = state.selected?.type === "line" && state.selected.id === line.id;
      const path = lineRenderPathCache.get(line.id) || buildLineRenderPath(line);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.setLineDash([]);
      ctx.globalAlpha = emphasizedLineId && emphasizedLineId !== line.id
        ? 0.22
        : line.active === false
          ? 0.42
          : 1;
      ctx.strokeStyle = line.color;
      ctx.lineWidth = (selected ? 7 : 5.5) * k;
      ctx.stroke(path);
      ctx.globalAlpha = 1;
    }

    if (state.draft && state.draft.stationIds.length) {
      const ids = state.draft.stationIds;
      linePath(null, ids, state.draft.nodes || []);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = state.draft.color;
      ctx.lineWidth = 6 * k;
      if ((state.draft.nodes || []).length) {
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
      } else {
        ctx.setLineDash([16 * k, 8 * k]);
        ctx.lineDashOffset = (-(performance.now() / 45) % 24) * k;
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawLineNodes() {
    if (!nodeOverlayLineId) return;
    const line = lineById(nodeOverlayLineId);
    if (!line) return;
    const area = visibleAreaKm2();
    if (CITY_ID === "quanzhou" ? area > 14_000 : area > 10_000) return;
    const radius = 5.2 / view.scale;
    for (const node of line.nodes || []) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#D33A32";
      ctx.fill();
    }
  }

  function drawExtensionOverview(line) {
    if (!line || line.stations.length < 2) return;
    const k = 1 / view.scale;
    linePath(line);
    ctx.strokeStyle = line.color;
    ctx.lineWidth = 6 * k;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
    for (const stationId of [line.stations[0], line.stations[line.stations.length - 1]]) {
      const station = stationById(stationId);
      if (!station) continue;
      ctx.beginPath();
      ctx.arc(station.x, station.y, 5.98 * k, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFDF7";
      ctx.fill();
      ctx.strokeStyle = "#263C3D";
      ctx.lineWidth = 2 * k;
      ctx.stroke();
    }
  }

  function drawDepots() {
    if (!depotModeEnabled) return;
    const area = visibleAreaKm2();
    if (CITY_ID === "quanzhou" ? area > 14_000 : area > 10_000) return;
    const k = 1 / view.scale;
    const radius = 5.2 * k;
    for (let lineIndex = 0; lineIndex < state.lines.length; lineIndex += 1) {
      const line = state.lines[lineIndex];
      const point = depotWorldPoint(line);
      if (!point) continue;
      ctx.beginPath();
      ctx.moveTo(point.x, point.y - radius);
      ctx.lineTo(point.x + radius * 0.9, point.y + radius * 0.75);
      ctx.lineTo(point.x - radius * 0.9, point.y + radius * 0.75);
      ctx.closePath();
      ctx.fillStyle = "#FFFDF7";
      ctx.fill();
      ctx.strokeStyle = "#1F292B";
      ctx.lineWidth = 1.7 * k;
      ctx.stroke();
      const label = `${getLineDisplayName(line, lineIndex + 1)}车库`;
      ctx.font = `600 ${9 * k}px "Microsoft YaHei UI", sans-serif`;
      const labelWidth = ctx.measureText(label).width + 12 * k;
      const labelHeight = 17 * k;
      const labelX = point.x - labelWidth / 2;
      const labelY = point.y + 10 * k;
      ctx.fillStyle = "#BFE8F8";
      ctx.beginPath();
      roundedRectPath(labelX, labelY, labelWidth, labelHeight, 5 * k);
      ctx.fill();
      ctx.strokeStyle = "rgba(40, 93, 116, 0.35)";
      ctx.lineWidth = 1 * k;
      ctx.stroke();
      ctx.fillStyle = "#244A5B";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, point.x, labelY + labelHeight / 2);
    }
  }

  function trainVisualProgress(progress) {
    const p = clamp(Number(progress) || 0, 0, 1);
    return p * p * p * (p * (p * 6 - 15) + 10);
  }

  function trainWorldState(line, train) {
    const cycle = trainRoute(line, train);
    if (!cycle.length) return null;
    const current = stationById(cycle[train.cycleIndex]);
    const next = stationById(cycle[(train.cycleIndex + 1) % cycle.length]);
    if (!current || !next) return null;
    const visualProgress = trainVisualProgress(train.progress);
    const sampled = samplePolyline(
      segmentWorldPoints(line, current, next),
      visualProgress,
    );
    return {
      cycle,
      current,
      next,
      visualProgress,
      x: sampled?.x ?? current.x,
      y: sampled?.y ?? current.y,
      angle: sampled?.angle ?? Math.atan2(next.y - current.y, next.x - current.x)
    };
  }

  function drawTrains() {
    const area = visibleAreaKm2();
    if (CITY_ID === "quanzhou" ? area > 14_000 : area > 10_000) return;
    const k = 1 / view.scale;
    const bodyMetrics = {
      A: { carLength: 4.5, width: 9.2 },
      B: { carLength: 4.1, width: 8.3 },
      C: { carLength: 3.7, width: 7.1 },
      F: { carLength: 4.7, width: 8.8 },
      L: { carLength: 3.9, width: 7.6 }
    };
    const trainPaths = new Map();
    let selectedShadowPath = null;
    const appendTrainRect = (path, x, y, angle, halfLength, halfWidth) => {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const fx = cos * halfLength;
      const fy = sin * halfLength;
      const nx = -sin * halfWidth;
      const ny = cos * halfWidth;
      path.moveTo(x + fx + nx, y + fy + ny);
      path.lineTo(x + fx - nx, y + fy - ny);
      path.lineTo(x - fx - nx, y - fy - ny);
      path.lineTo(x - fx + nx, y - fy + ny);
      path.closePath();
    };
    for (const line of state.lines) {
      if (line.active === false || !line.trains.length || line.stations.length < 2) continue;
      for (const train of line.trains) {
        const stateAtTrain = trainWorldState(line, train);
        if (!stateAtTrain) continue;
        const { x, y, angle } = stateAtTrain;
        if (!isWorldPointVisible(x, y, 40)) continue;
        const metrics = bodyMetrics[line.trainType] || bodyMetrics.B;
        const bodyLength = clamp((line.cars || 6) * metrics.carLength, 9, 34) * TRAIN_VISUAL_SCALE * k;
        const bodyWidth = metrics.width * TRAIN_VISUAL_SCALE * k;
        const halfLength = bodyLength / 2;
        const halfWidth = bodyWidth / 2;
        const selected =
          state.selected?.type === "train" &&
          state.selected.lineId === line.id &&
          state.selected.id === train.id;
        const loadLevel = trainLoadLevel(train);
        if (selected) {
          selectedShadowPath ||= new Path2D();
          appendTrainRect(selectedShadowPath, x, y, angle, halfLength + 0.9 * k, halfWidth + 0.9 * k);
        }
        const color = TRAIN_LOAD_COLORS[loadLevel - 1];
        let path = trainPaths.get(color);
        if (!path) {
          path = new Path2D();
          trainPaths.set(color, path);
        }
        appendTrainRect(path, x, y, angle, halfLength, halfWidth);
      }
    }
    if (selectedShadowPath) {
      ctx.fillStyle = "rgba(33,48,57,0.18)";
      ctx.fill(selectedShadowPath);
    }
    for (const [color, path] of trainPaths) {
      ctx.fillStyle = color;
      ctx.fill(path);
    }
  }

  function drawStations() {
    const k = 1 / view.scale;
    const area = visibleAreaKm2();
    if (CITY_ID === "quanzhou" ? area > 14_000 : area > 10_000) return;
    const labels = [];
    const selectedLineId = state.selected?.type === "line"
      ? state.selected.id
      : state.selected?.type === "train"
        ? state.selected.lineId
        : null;
    const showCongestionRings = shouldShowCongestionRings();
    const showStationNames = shouldShowStationNames() && performance.now() >= labelSuppressedUntil;
    const hideBuiltStationNames = state.tool === "station";
    for (const station of state.stations) {
      if (isMacauStationHidden(station)) continue;
      if (!isWorldPointVisible(station.x, station.y)) continue;
      const lines = stationLines(station.id);
      const waiting = stationWaitingPeople(station);
      const selected = state.selected?.type === "station" && state.selected.id === station.id;
      const hovered = station.id === hoverStationId;
      const transfer = lines.length > 1;
      const suspended = isStationSuspended(station.id);
      const festivalTarget =
        ["musicFestival", "marathon"].includes(state.specialEvent?.id) &&
        state.specialEvent.targetStationId === station.id;
      const onSelectedLine = Boolean(selectedLineId && lines.some((line) => line.id === selectedLineId));
      const level = congestionLevel(waiting);

      if (waiting > 0 && showCongestionRings) {
        const ringRadius = 6 * k;
        ctx.beginPath();
        ctx.arc(station.x, station.y, ringRadius, 0, Math.PI * 2);
        ctx.strokeStyle = congestionColor(level);
        ctx.lineWidth = 1.3 * k;
        ctx.stroke();
      }

      if (transfer) {
        ctx.beginPath();
        ctx.arc(station.x, station.y, (selected ? 8.2 : 7.2) * k, 0, Math.PI * 2);
        ctx.fillStyle = "#E8B54D";
        ctx.fill();
        ctx.strokeStyle = "rgba(255,253,246,0.95)";
        ctx.lineWidth = 1.5 * k;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(station.x, station.y, (selected ? 6.2 : 5.2) * k, 0, Math.PI * 2);
      ctx.fillStyle = "#FFFDF7";
      ctx.fill();
      ctx.strokeStyle = selected ? "#213039" : transfer ? "#6A5B37" : "#334A50";
      ctx.lineWidth = (selected ? 2.3 : 1.7) * k;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(station.x, station.y, 1.75 * k, 0, Math.PI * 2);
      ctx.fillStyle = congestionColor(level);
      ctx.fill();

      if (suspended) {
        ctx.strokeStyle = "#B2282D";
        ctx.lineWidth = 2.2 * k;
        ctx.beginPath();
        ctx.arc(station.x, station.y, 7.8 * k, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(station.x - 3.4 * k, station.y - 3.4 * k);
        ctx.lineTo(station.x + 3.4 * k, station.y + 3.4 * k);
        ctx.moveTo(station.x + 3.4 * k, station.y - 3.4 * k);
        ctx.lineTo(station.x - 3.4 * k, station.y + 3.4 * k);
        ctx.stroke();
      }

      if (festivalTarget) {
        ctx.strokeStyle = "#D49B22";
        ctx.lineWidth = 2.4 * k;
        ctx.beginPath();
        ctx.arc(station.x, station.y, 10 * k, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (
        showStationNames &&
        !hideBuiltStationNames &&
        (!selectedLineId || onSelectedLine) &&
        (selected || hovered || transfer || lines.length)
      ) {
        labels.push({ station, selected, hovered, transfer, onSelectedLine });
      }
    }

    const occupied = [];
    labels.sort((a, b) =>
      Number(b.selected) - Number(a.selected) ||
      Number(b.onSelectedLine) - Number(a.onSelectedLine)
    );
    for (const item of labels) {
      const { station, selected, hovered, transfer, onSelectedLine } = item;
      const labelScale = 0.85;
      ctx.font = selected
        ? `700 ${17 * labelScale * k}px "Microsoft YaHei UI", sans-serif`
        : `600 ${15 * labelScale * k}px "Microsoft YaHei UI", sans-serif`;
      const labelText = displayText(station.name);
      const textWidth = measureTextCached(labelText);
      const width = textWidth + (transfer ? 28 : 12) * labelScale * k;
      const x = station.x + 14 * k;
      const y = station.y - 25 * k;
      const box = { x, y, w: width, h: 21 * labelScale * k };
      const collision = occupied.some((other) =>
        !(box.x + box.w < other.x || other.x + other.w < box.x ||
          box.y + box.h < other.y || other.y + other.h < box.y)
      );
      if (collision && !selected && !hovered && area >= 900) continue;
      occupied.push(box);

      ctx.fillStyle = onSelectedLine
        ? "rgba(218,181,73,0.95)"
        : selected
          ? "rgba(33,48,57,0.92)"
          : "rgba(255,253,247,0.83)";
      ctx.beginPath();
      roundedRectPath(x, y, width, 21 * labelScale * k, 6 * labelScale * k);
      ctx.fill();
      ctx.strokeStyle = "rgba(33,48,57,0.08)";
      ctx.lineWidth = labelScale * k;
      ctx.stroke();
      if (transfer) {
        ctx.fillStyle = "#E2AD45";
        ctx.beginPath();
        ctx.arc(
          x + 10 * labelScale * k,
          y + 10.5 * labelScale * k,
          3.4 * labelScale * k,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = onSelectedLine ? "#493A16" : selected ? "#FFFDF7" : "#33474D";
      ctx.fillText(
        labelText,
        x + (transfer ? 17 : 6) * labelScale * k,
        y + 10.7 * labelScale * k,
      );
    }
  }

  function drawHoverGuide() {
    const k = 1 / view.scale;
    if (!state.draft || !state.draft.stationIds.length) return;
    const lastStation = stationById(state.draft.stationIds[state.draft.stationIds.length - 1]);
    if (!lastStation) return;
    const lastSegmentIndex = state.draft.stationIds.length - 1;
    const trailingNode = (state.draft.nodes || [])
      .filter((node) => node.afterIndex === lastSegmentIndex)
      .sort((left, right) => (right.order || 0) - (left.order || 0))[0];
    const last = trailingNode || lastStation;
    const target = hoverCandidateId
      ? CANDIDATES.find((candidate) => candidate.id === hoverCandidateId)
      : hoverStationId
        ? stationById(hoverStationId)
        : mouseWorld;
    if (!target || (target.x == null && target.lon == null)) return;
    const targetX = target.x ?? projectLon(target.lon);
    const targetY = target.y ?? projectLat(target.lat);
    ctx.save();
    ctx.setLineDash([7, 8]);
    ctx.strokeStyle = state.draft.color;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 3 * k;
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(targetX, targetY);
    ctx.stroke();
    ctx.restore();
  }

  function followSelectedTrain() {
    if (state.selected?.type !== "train") return;
    const line = lineById(state.selected.lineId);
    const train = line?.trains.find((item) => item.id === state.selected.id);
    if (!line || !train) return;
    const position = trainWorldState(line, train);
    if (!position) return;
    const width = canvas.width / Math.max(1, view.dpr);
    const height = canvas.height / Math.max(1, view.dpr);
    view.offsetX = width / 2 - position.x * view.scale;
    view.offsetY = height / 2 - position.y * view.scale;
    constrainView();
  }

  function ensureMapLayer() {
    const signature = [
      canvas.width,
      canvas.height,
      view.dpr,
      view.scale
    ].join(":");
    const width = canvas.width / view.dpr;
    const height = canvas.height / view.dpr;
    const margin = MAP_CACHE_MARGIN_CSS;
    const cacheWidth = width + margin * 2;
    const cacheHeight = height + margin * 2;
    const dx = view.offsetX - mapLayerOriginX;
    const dy = view.offsetY - mapLayerOriginY;
    if (
      signature === mapLayerSignature &&
      Math.abs(dx) <= margin &&
      Math.abs(dy) <= margin
    ) {
      return {
        dx: -margin + dx,
        dy: -margin + dy,
        dw: cacheWidth,
        dh: cacheHeight,
      };
    }

    const expectedWidth = Math.max(1, Math.round(cacheWidth * view.dpr));
    const expectedHeight = Math.max(1, Math.round(cacheHeight * view.dpr));
    if (mapLayerCanvas.width !== expectedWidth || mapLayerCanvas.height !== expectedHeight) {
      mapLayerCanvas.width = expectedWidth;
      mapLayerCanvas.height = expectedHeight;
    }
    ctx = mapLayerContext;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, cacheWidth, cacheHeight);
    ctx.fillStyle = "#D5D9D6";
    ctx.fillRect(0, 0, cacheWidth, cacheHeight);
    ctx.save();
    ctx.translate(margin + view.offsetX, margin + view.offsetY);
    ctx.scale(view.scale, view.scale);
    drawMapBackground(true);
    mapLayerLabelsSuppressed = performance.now() < labelSuppressedUntil;
    ctx.restore();
    ctx = mainContext;
    mapLayerSignature = signature;
    mapLayerOriginX = view.offsetX;
    mapLayerOriginY = view.offsetY;
    mapLayerScale = view.scale;
    return { dx: -margin, dy: -margin, dw: cacheWidth, dh: cacheHeight };
  }

  function renderCanvas() {
    followSelectedTrain();
    beginFrameMetrics();
    const width = canvas.width / view.dpr;
    const height = canvas.height / view.dpr;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#D5D9D6";
    ctx.fillRect(0, 0, width, height);
    const mapPlacement = ensureMapLayer();
    ctx.drawImage(
      mapLayerCanvas,
      mapPlacement.dx,
      mapPlacement.dy,
      mapPlacement.dw || width,
      mapPlacement.dh || height,
    );
    ctx.save();
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);
    if (state.draft?.mode === "extend-select") {
      drawExtensionOverview(lineById(state.draft.lineId));
    } else if (state.tool === "station") {
      drawLines();
      drawDepots();
      drawTrains();
      drawStations();
      drawCandidates();
      drawLineNodes();
      drawHoverGuide();
      drawHoveredCandidateTopLayer();
    } else {
      drawCandidates();
      drawLines();
      drawDepots();
      drawHoverGuide();
      drawTrains();
      drawStations();
      drawLineNodes();
    }
    ctx.restore();
    renderExtensionChooser();
    renderMacauLockPanel();
  }

  function renderLineList() {
    dom.lineList.innerHTML = "";
    for (let index = 0; index < state.lines.length; index += 1) {
      const line = state.lines[index];
      const selected = state.selected?.type === "line" && state.selected.id === line.id;
      const card = document.createElement("article");
      card.className = `line-card${selected ? " selected" : ""}`;
      card.dataset.lineId = line.id;
      card.style.setProperty("--line-color", line.color);
      const first = stationById(line.stations[0]);
      const last = stationById(line.stations[line.stations.length - 1]);
      const endpoints = first && last ? `${first.name} ↔ ${last.name}` : "尚未成形";
      const serviceText = `${minutesToTime(line.serviceStart)}–${minutesToTime(line.serviceEnd)}`;
      const serviceState = suspendedLineIdSet.has(line.id)
        ? "特殊事件停运"
        : line.active === false
          ? "暂停运营"
          : isLineInService(line)
            ? "运营中"
            : line.trains.length
              ? "末班回段"
              : "休班";
      card.innerHTML = `
        <div class="line-card-top">
          <div class="line-name">
            <span class="line-badge">${index + 1}</span>
            ${escapeHtml(getLineDisplayName(line, index + 1))}
          </div>
          <span class="line-sub">${serviceText} · ${serviceState}</span>
        </div>
        <div class="line-sub">${endpoints} · ${line.isLoop ? "环线" : "往返"} · ${line.interval} 分钟 · ${line.speedKmh || DEFAULT_LINE_SPEED} km/h · ${line.trainType || "B"}型 ${line.cars || 6} 节</div>
        <div class="line-card-stats">
          <span><strong>${line.stations.length}</strong> 站</span>
          <span><strong>${line.trains.length}</strong> 列车</span>
          <span><strong>${formatCompact(line.ridesToday || 0)}</strong> 人次</span>
        </div>
      `;
      dom.lineList.appendChild(card);
    }
    if (dom.lineList.dataset.clickDelegated !== "1") {
      dom.lineList.dataset.clickDelegated = "1";
      dom.lineList.addEventListener("click", (event) => {
        const card = event.target.closest("[data-line-id]");
        if (card) selectEntity("line", card.dataset.lineId);
      });
    }

    dom.emptyLineCard.classList.toggle("hidden", state.lines.length > 0);
  }

  function renderStationDetail(station) {
    const lines = stationLines(station.id);
    const destinationGroups = stationWaitingDestinations(station);
    const waitingPeople = stationWaitingPeople(station);
    const level = congestionLevel(waitingPeople);
    const crowdPercent = clamp((waitingPeople / 2_600) * 100, 0, 100);
    const crowdColor = congestionColor(level);
    dom.detailTitle.textContent = lines.length > 1 ? "换乘站详情" : "车站详情";
    dom.detailContent.innerHTML = `
      <div class="detail-title-row">
        <span class="detail-color" style="--detail-color:${lines[0]?.color || "#7B8A84"}"></span>
        ${station.name}
      </div>
      <div class="line-sub">${station.district || "广州"} · ${station.category} · 客流潜力 ${station.demand.toFixed(1)}${lines.length > 1 ? ` · ${lines.length} 线换乘` : ""}${station.transferGroup ? ` · ${escapeHtml(station.transferGroup)}虚拟换乘组` : ""}</div>
      <div class="station-lines">
        ${lines.length
          ? lines.map((line) => {
              const index = state.lines.findIndex((item) => item.id === line.id) + 1;
              return `<span class="station-line-chip"><i style="--chip-color:${line.color}"></i>${escapeHtml(getLineDisplayName(line, index))}</span>`;
            }).join("")
          : '<span class="station-line-chip">尚未接入线路</span>'}
      </div>
      <div class="station-crowd-row">
        <span>站内候车</span>
        <strong style="color:${congestionColor(level)}">${formatCompact(waitingPeople)} 人</strong>
      </div>
      <div class="crowd-track">
        <div class="crowd-fill" style="width:${crowdPercent}%;background:${crowdColor}"></div>
      </div>
      <div class="station-destination-panel">
        <div class="station-destination-title">候车去向</div>
        ${destinationGroups.length
          ? destinationGroups.map(({ line, destinations }) => {
              const lineIndex = state.lines.findIndex((item) => item.id === line.id) + 1;
              return `<div class="station-destination-row">
                <strong><i style="--chip-color:${line.color}"></i>${escapeHtml(getLineDisplayName(line, lineIndex))}</strong>
                <span>${destinations.map((destination) =>
                  `${escapeHtml(destination.label)} ${formatCompact(destination.count)} 人`
                ).join(" · ")}</span>
              </div>`;
            }).join("")
          : '<div class="station-destination-empty">该站尚未接入运营线路</div>'}
      </div>
      <div class="mini-metrics">
        <div class="mini-metric"><span>今日进站</span><strong>${formatCompact(station.entryToday || 0)}</strong></div>
        <div class="mini-metric"><span>今日出站</span><strong>${formatCompact(station.exitToday || 0)}</strong></div>
        <div class="mini-metric"><span>今日换乘</span><strong>${formatCompact(station.transfersToday || 0)}</strong></div>
      </div>
      ${lines.length > 1 ? '<div class="help-footnote" style="margin-top:8px;padding:7px 9px;font-size:8px">两条及以上线路共站，系统会自动把这里作为换乘站参与寻路。</div>' : ""}
    `;
  }

  function renderTrainDetail(line, train) {
    const position = trainWorldState(line, train);
    if (!position) return;
    const passengers = trainPassengerCount(train);
    const loadPercent = train.capacity ? Math.round((passengers / train.capacity) * 100) : 0;
    const loadLevel = trainLoadLevel(train);
    const lineIndex = state.lines.findIndex((item) => item.id === line.id) + 1;
    const trainIndex = line.trains.findIndex((item) => item.id === train.id) + 1;
    dom.detailTitle.textContent = "车辆详情";
    dom.detailContent.innerHTML = `
      <div class="detail-title-row">
        <span class="detail-color" style="--detail-color:${line.color}"></span>
        ${escapeHtml(getLineDisplayName(line, lineIndex))} · 列车 ${trainIndex}
      </div>
      <div class="line-sub">${escapeHtml(position.current.name)} → ${escapeHtml(position.next.name)}</div>
      <div class="train-follow-card">
        <span>下一站</span>
        <strong>${escapeHtml(position.next.name)}</strong>
        <small>区间进度 ${Math.round(position.visualProgress * 100)}% · 拥挤 ${loadLevel}/10 · 最高允许 110%</small>
      </div>
      <div class="mini-metrics">
        <div class="mini-metric"><span>现载客</span><strong>${formatCompact(passengers)}</strong></div>
        <div class="mini-metric"><span>定员</span><strong>${formatCompact(train.capacity)}</strong></div>
        <div class="mini-metric"><span>载客率</span><strong>${loadPercent}%</strong></div>
      </div>
      <div class="detail-actions">
        <button id="stopFollowBtn" type="button">停止跟随</button>
      </div>
    `;
    document.getElementById("stopFollowBtn").addEventListener("click", () => {
      state.selected = { type: "line", id: line.id };
      renderInspector();
      toast("已停止跟随车辆");
    });
  }

  function renderLineDetail(line) {
    const index = state.lines.findIndex((item) => item.id === line.id) + 1;
    const dispatchedRuns = (line.forwardDispatched || 0) + (line.reverseDispatched || 0);
    const loopAnchor = line.isLoop ? stationById(lineLoopAnchorId(line)) : null;
    const extraTerminal = earlierTerminalId(line);
    const extraTerminalStation = stationById(extraTerminal);
    const passengersOnboard = line.trains.reduce((sum, train) => sum + trainPassengerCount(train), 0);
    const capacity = line.trains.reduce((sum, train) => sum + train.capacity, 0);
    const loadPercent = capacity ? Math.round((passengersOnboard / capacity) * 100) : 0;
    dom.detailTitle.textContent = "线路详情";
    dom.detailContent.innerHTML = `
      <div class="detail-title-row">
        <label class="line-color-editor" title="更改线路标识色">
          <input id="lineColorInput" type="color" value="${line.color}" aria-label="更改线路标识色">
          <span class="detail-color" style="--detail-color:${line.color}"></span>
          <small>改色</small>
        </label>
        <input class="line-name-input" id="lineNameInput" type="text" maxlength="24" value="${escapeHtml(getLineDisplayName(line, index))}" aria-label="线路名称">
        <button class="line-name-save" id="saveLineNameBtn" type="button">确定</button>
        <span class="line-detail-meta">${line.stations.length} 站</span>
      </div>
      <div class="line-color-panel">
        <div class="line-color-panel-title">${CITY_THEME.paletteTitle}</div>
        <div class="line-color-swatches">
          ${(CITY_THEME.hideOfficialPalette ? [] : OFFICIAL_LINE_COLORS).concat(EXTRA_LINE_COLORS.map((color, colorIndex) => ({
            color,
            line: EXTRA_COLOR_NAMES[colorIndex] || color
          }))).map((item) =>
            `<button type="button" data-line-color="${item.color}" title="${escapeHtml(item.line)} · ${item.color}" aria-label="${escapeHtml(item.line)} ${item.color}" style="--swatch-color:${item.color}" class="${item.color.toUpperCase() === line.color.toUpperCase() ? "active" : ""}"></button>`
          ).join("")}
        </div>
        <div class="line-hex-controls">
          <span>六位色号</span>
          <input id="lineHexInput" type="text" maxlength="7" value="${line.color.replace("#", "")}" placeholder="RRGGBB">
          <button id="applyLineHexBtn" type="button">应用</button>
        </div>
      </div>
      <div class="headway-display">
        <span>当前${schedulePeriodLabel(schedulePeriodFor(state.clockMinutes))}间隔</span>
        <strong><span id="headwayValue">${line.interval.toFixed(1).replace(/\.0$/, "")}</span><small> 分钟</small></strong>
      </div>
      <div class="schedule-headway-grid">
        ${[
          ["peak", "高峰", "07:30–09:30 / 16:30–19:00"],
          ["offPeak", "平峰", "07:00–07:30 / 09:30–16:30 / 19:00–20:30"],
          ["low", "低峰", "其余运营时间"],
        ].map(([key, label, hint]) => `
          <label class="schedule-headway-row">
            <span><strong>${label}</strong><small>${hint}</small></span>
            <input class="headway-slider schedule-headway-slider" data-schedule-period="${key}" type="range" min="${MIN_LINE_HEADWAY}" max="${MAX_LINE_HEADWAY}" step="0.5" value="${line.schedule[key]}" style="--detail-color:${line.color}">
            <output data-schedule-output="${key}">${line.schedule[key].toFixed(1).replace(/\.0$/, "")}</output>
          </label>
        `).join("")}
      </div>
      <div class="slider-labels"><span>${MIN_LINE_HEADWAY} 分 · 高成本</span><span>${MAX_LINE_HEADWAY} 分 · 低成本</span></div>
      <div class="actual-headway">实际排车 <strong id="actualHeadwayValue">${line.scheduleHeadway ? line.scheduleHeadway.toFixed(1) : line.interval}</strong> 分钟 · ${line.trains.length} 列车</div>
      <div class="line-speed-panel" style="--detail-color:${line.color}">
        <div class="line-speed-heading">
          <span>线路速度</span>
          <strong><span id="lineSpeedValue">${line.speedKmh}</span><small> km/h</small></strong>
        </div>
        <input id="lineSpeedSlider" type="range" min="${LINE_SPEED_MIN}" max="${LINE_SPEED_MAX}" step="10" value="${line.speedKmh}" style="--detail-color:${line.color}">
        <div class="slider-labels"><span>${LINE_SPEED_MIN} km/h · 节能</span><span>${LINE_SPEED_MAX} km/h · 快速</span></div>
      </div>
      <div class="line-mode-panel">
        <div>
          <span>线路形态</span>
          <strong>${line.isLoop ? "环线运营" : "往返运营"}</strong>
        </div>
        <button id="toggleLoopBtn" type="button"${line.stations.length < 3 ? " disabled" : ""}>${line.isLoop ? "取消环线" : "设为环线"}</button>
      </div>
      ${depotModeEnabled ? `
        <div class="line-mode-panel">
          <div>
            <span>车库</span>
            <strong>${line.depot ? "已设置区间车库" : "等待设置"}</strong>
          </div>
          <button id="moveDepotBtn" type="button"${line.stations.length < 2 ? " disabled" : ""}>更改位置</button>
        </div>
      ` : ""}
      <div class="service-hours">
        <div class="service-hours-heading">
          <span>运营时间</span>
          <strong>${isLineInService(line) ? "当前运营中" : "当前休班"}</strong>
        </div>
        <div class="service-time-row">
          <label>首班 <input id="serviceStartInput" type="time" value="${minutesToTime(line.serviceStart)}"></label>
          <span>至</span>
          <label>末班 <input id="serviceEndInput" type="time" value="${minutesToTime(line.serviceEnd)}"></label>
        </div>
        ${depotModeEnabled && line.depot
          ? `<div class="daily-runs-row"><span>车库模式：单向每 ${line.interval} 分钟发车，首列车第二次经过车库后停止发车</span></div>`
          : `<div class="daily-runs-row"><span>双向每 ${line.interval} 分钟持续发车，首班列车到达终点后停止发车</span></div>`}
        <div class="schedule-note">
          ${depotModeEnabled && line.depot
            ? `车库位于所选区间中点；运营结束后列车运行到车库再退出服务`
            : line.isLoop
              ? `环线锚点：${escapeHtml(loopAnchor?.name || "拼音排序最前站")} · 双向班次与车辆数保持相等`
              : `奇数班次时由拼音排序较前的 ${escapeHtml(extraTerminalStation?.name || "起点站")} 多发一班`}
        </div>
      </div>
      <div class="formation-panel">
        <div class="formation-heading">
          <span>车型与编组</span>
          <strong>${TRAIN_TYPES[line.trainType].label} ${line.cars} 节 · 定员 ${line.cars * TRAIN_TYPES[line.trainType].carCapacity} 人</strong>
        </div>
        <div class="formation-cost">线路运营成本约 ${formatCompact(lineOperatingCostPerMinute(line))} 元/分钟 · ${formatCompact(lineOperatingCostPerMinute(line) * 60)} 元/小时</div>
        <div class="train-type-options">
          ${Object.entries(TRAIN_TYPES).map(([type, config]) => `<button type="button" data-train-type="${type}" class="${type === line.trainType ? "active" : ""}">${config.label}<small>${config.carCapacity}人/节</small></button>`).join("")}
        </div>
        <div class="formation-options">
          ${FORMATIONS.map((cars) => `<button type="button" data-cars="${cars}" class="${cars === line.cars ? "active" : ""}">${cars} 节</button>`).join("")}
        </div>
      </div>
      <div class="mini-metrics">
        <div class="mini-metric"><span>列车</span><strong>${line.trains.length}</strong></div>
        <div class="mini-metric"><span>载客率</span><strong>${loadPercent}%</strong></div>
        <div class="mini-metric"><span>今日人次</span><strong>${formatCompact(line.ridesToday || 0)}</strong></div>
      </div>
      <div class="detail-actions">
        <button id="extendLineBtn" type="button">延长线路</button>
        <button id="toggleLineBtn" type="button">${line.active === false ? "恢复运营" : "暂停运营"}</button>
        <button class="danger" id="deleteLineBtn" type="button">删除</button>
      </div>
    `;

    const lineNameInput = document.getElementById("lineNameInput");
    const saveLineNameBtn = document.getElementById("saveLineNameBtn");
    const commitLineName = () => {
      line.name = normalizeEditedLineName(lineNameInput.value);
      lineNameInput.value = getLineDisplayName(line, index);
      renderLineList();
      saveState();
      toast(`线路名称已设为「${lineNameInput.value}」`);
      lineNameInput.blur();
      renderInspector();
    };
    saveLineNameBtn.addEventListener("click", commitLineName);
    lineNameInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        commitLineName();
      }
    });
    const lineColorInput = document.getElementById("lineColorInput");
    const lineHexInput = document.getElementById("lineHexInput");
    const applyLineHexBtn = document.getElementById("applyLineHexBtn");
    const syncLineColorControls = () => {
      const colorDot = dom.detailContent.querySelector(".detail-color");
      if (colorDot) colorDot.style.setProperty("--detail-color", line.color);
      lineColorInput.value = line.color;
      if (lineHexInput) lineHexInput.value = line.color.replace("#", "");
      dom.detailContent.querySelectorAll("[data-line-color]").forEach((button) => {
        button.classList.toggle("active", button.dataset.lineColor.toUpperCase() === line.color.toUpperCase());
      });
    };
    const applyLineColor = (color, showConfirmation = false) => {
      const normalized = normalizeHexColor(color);
      if (!normalized) {
        toast("请输入六位十六进制色号，例如 1A2B3C", true);
        return;
      }
      line.color = normalized;
      syncLineColorControls();
      renderLineList();
      saveState();
      if (showConfirmation) toast(`线路 ${index} 标识色已更新为 ${normalized}`);
    };
    lineColorInput.addEventListener("input", () => {
      applyLineColor(lineColorInput.value);
    });
    lineColorInput.addEventListener("change", () => {
      applyLineColor(lineColorInput.value, true);
    });
    dom.detailContent.querySelectorAll("[data-line-color]").forEach((button) => {
      button.addEventListener("click", () => applyLineColor(button.dataset.lineColor, true));
    });
    const applyLineHex = () => {
      const normalized = normalizeHexColor(lineHexInput.value);
      if (!normalized) {
        toast("请输入六位十六进制色号，例如 1A2B3C", true);
        lineHexInput.value = line.color.replace("#", "");
        return;
      }
      applyLineColor(normalized, true);
    };
    applyLineHexBtn.addEventListener("click", applyLineHex);
    lineHexInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        applyLineHex();
      }
    });
    for (const scheduleSlider of document.querySelectorAll("[data-schedule-period]")) {
      scheduleSlider.addEventListener("input", () => {
        const period = scheduleSlider.dataset.schedulePeriod;
        line.schedule[period] = normalizeLineHeadway(scheduleSlider.value);
        const output = document.querySelector(`[data-schedule-output="${period}"]`);
        if (output) {
          output.textContent = line.schedule[period].toFixed(1).replace(/\.0$/, "");
        }
        const effective = effectiveLineHeadway(line);
        line.interval = effective;
        const display = document.getElementById("headwayValue");
        if (display) display.textContent = effective.toFixed(1).replace(/\.0$/, "");
        renderLineList();
      });
      scheduleSlider.addEventListener("change", () => {
        rerouteAllWaiting();
        renderInspector();
        saveState();
        toast(`${schedulePeriodLabel(scheduleSlider.dataset.schedulePeriod)}发车间隔已调整`);
      });
    }
    const speedSlider = document.getElementById("lineSpeedSlider");
    speedSlider.addEventListener("input", () => {
      line.speedKmh = normalizeLineSpeed(Number(speedSlider.value));
      const display = document.getElementById("lineSpeedValue");
      if (display) display.textContent = line.speedKmh;
      rebuildTrains(line);
      const actualHeadway = document.getElementById("actualHeadwayValue");
      if (actualHeadway) actualHeadway.textContent = line.scheduleHeadway.toFixed(1);
      renderLineList();
    });
    speedSlider.addEventListener("change", () => {
      rerouteAllWaiting();
      renderInspector();
      saveState();
      toast(`线路 ${index} 目标速度调整为 ${line.speedKmh} km/h`);
    });
    document.getElementById("toggleLoopBtn").addEventListener("click", () => {
      if (line.stations.length < 3) {
        toast("环线至少需要 3 座车站", true);
        return;
      }
      line.isLoop = !line.isLoop;
      rebuildTrains(line);
      rerouteAllWaiting();
      renderInspector();
      saveState();
      toast(`线路 ${index} 已${line.isLoop ? "切换为环线" : "恢复为往返线"}`);
    });
    const serviceStartInput = document.getElementById("serviceStartInput");
    const serviceEndInput = document.getElementById("serviceEndInput");
    const dailyRunsInput = document.getElementById("dailyRunsInput");
    const updateServiceHours = () => {
      line.serviceStart = timeValueToMinutes(serviceStartInput.value, line.serviceStart);
      line.serviceEnd = timeValueToMinutes(serviceEndInput.value, line.serviceEnd);
      rebuildTrains(line);
      rerouteAllWaiting();
      renderInspector();
      saveState();
      toast(`运营时间已设为 ${minutesToTime(line.serviceStart)}–${minutesToTime(line.serviceEnd)}`);
    };
    serviceStartInput.addEventListener("change", updateServiceHours);
    serviceEndInput.addEventListener("change", updateServiceHours);
    dailyRunsInput?.addEventListener("change", () => {
      const requested = Number(dailyRunsInput.value);
      const normalized = normalizeDailyRuns(requested, line.isLoop);
      line.dailyRuns = normalized;
      dailyRunsInput.value = String(normalized);
      rebuildTrains(line);
      rerouteAllWaiting();
      renderInspector();
      saveState();
      toast(
        line.isLoop && normalized !== Math.round(requested)
          ? `环线班次已调整为偶数 ${normalized} 班，双向车辆数保持相等`
          : `每日双向班次已设为 ${normalized} 班`
      );
    });
    dom.detailContent.querySelectorAll("[data-cars]").forEach((button) => {
      button.addEventListener("click", () => {
        line.cars = Number(button.dataset.cars);
        rebuildTrains(line);
        rerouteAllWaiting();
        renderInspector();
        saveState();
        toast(`线路 ${index} 已调整为 ${line.cars} 节编组`);
      });
    });
    dom.detailContent.querySelectorAll("[data-train-type]").forEach((button) => {
      button.addEventListener("click", () => {
        line.trainType = button.dataset.trainType;
        rebuildTrains(line);
        rerouteAllWaiting();
        renderInspector();
        saveState();
        toast(`线路 ${index} 已调整为 ${TRAIN_TYPES[line.trainType].label}车`);
      });
    });
    document.getElementById("extendLineBtn").addEventListener("click", () => startExtendLine(line));
    document.getElementById("moveDepotBtn")?.addEventListener("click", () => {
      depotMoveLineId = line.id;
      depotPausedBeforeSetup = state.paused;
      state.paused = true;
      renderAll();
      toast("请点击该线路的新区间以移动车库", true);
    });
    document.getElementById("toggleLineBtn").addEventListener("click", () => toggleLineService(line));
    document.getElementById("deleteLineBtn").addEventListener("click", deleteSelectedLine);
  }

  function renderPressure() {
    const scrollTop = dom.pressureList.scrollTop;
    const stations = state.stations
      .filter((station) => stationLines(station.id).length)
      .map((station) => ({ station, lines: stationLines(station.id), waiting: stationWaitingPeople(station) }))
      .sort((a, b) => b.waiting - a.waiting);

    if (!stations.length) {
      dom.pressureList.innerHTML = '<div class="pressure-empty">线路开通后，这里会显示最拥挤的车站。</div>';
      dom.pressureLabel.textContent = "等待首条线路";
      return;
    }
    const highest = stations[0].waiting;
    const level = congestionLevel(highest);
    dom.pressureLabel.textContent = level >= 8 ? "需要立即疏解" : level >= 5 ? "局部压力上升" : "网络运行平稳";
    dom.pressureList.innerHTML = stations.map(({ station, lines, waiting }) => {
      const stationLevel = congestionLevel(waiting);
      return `
        <div class="pressure-row" data-station-id="${station.id}" style="--level-color:${congestionColor(stationLevel)}">
          <div><strong>${station.name}</strong><br><span>${lines.length} 线 · 今日 ${formatCompact(station.flowToday || 0)} 人次</span></div>
          <strong class="pressure-level"><small>${formatCompact(waiting)}人</small></strong>
        </div>
      `;
    }).join("");
    dom.pressureList.scrollTop = scrollTop;
    if (dom.pressureList.dataset.clickDelegated !== "1") {
      dom.pressureList.dataset.clickDelegated = "1";
      dom.pressureList.addEventListener("click", (event) => {
        const row = event.target.closest("[data-station-id]");
        if (row) selectEntity("station", row.dataset.stationId);
      });
    }
  }

  function renderStationFlow() {
    const scrollTop = dom.stationFlowList.scrollTop;
    const stations = state.stations
      .filter((station) => stationLines(station.id).length)
      .sort((left, right) => (right.flowToday || 0) - (left.flowToday || 0) || left.name.localeCompare(right.name, "zh-CN"));

    if (!stations.length) {
      dom.stationFlowList.innerHTML = '<div class="pressure-empty">线路开通后，这里会列出全部车站的日均客流。</div>';
      dom.flowLabel.textContent = "等待首条线路";
      return;
    }

    dom.flowLabel.textContent = `${stations.length} 座车站 · 今日由高到低`;
    dom.stationFlowList.innerHTML = stations.map((station) => {
      const lines = stationLines(station.id);
      return `
        <div class="station-flow-row" data-station-id="${station.id}">
          <div>
            <strong>${station.name}</strong>
            <small>${station.district || "广州"} · ${lines.length} 线 · 进 ${formatCompact(station.entryToday || 0)} / 出 ${formatCompact(station.exitToday || 0)}</small>
          </div>
          <em>${formatCompact(station.flowToday || 0)} 人次</em>
        </div>
      `;
    }).join("");
    dom.stationFlowList.scrollTop = scrollTop;
    if (dom.stationFlowList.dataset.clickDelegated !== "1") {
      dom.stationFlowList.dataset.clickDelegated = "1";
      dom.stationFlowList.addEventListener("click", (event) => {
        const row = event.target.closest("[data-station-id]");
        if (row) selectEntity("station", row.dataset.stationId);
      });
    }
  }

  function buildOrSelectCandidate(candidate) {
    if (!candidate) return null;
    const existing = state.stations.find((station) => station.candidateId === candidate.id);
    if (existing) {
      selectEntity("station", existing.id);
      focusStation(existing, true);
      return existing;
    }
    const station = createStation(candidate);
    if (station) {
      selectEntity("station", station.id);
      renderAll();
      focusStation(station, true);
    }
    return station;
  }

  function renderStationBrowser() {
    if (!dom.stationChoiceList) return;
    const term = (dom.stationSearch?.value || "").trim().toLowerCase();
    const visibleCandidates = CANDIDATES.filter((candidate) => !isMacauCandidateHidden(candidate));
    const districts = ["全部", ...new Set(visibleCandidates.map((candidate) => candidate.district))];
    if (!districts.includes(stationBrowserDistrict)) stationBrowserDistrict = "全部";
    dom.stationDistrictFilters.innerHTML = districts.map((district) => `
      <button type="button" class="${district === stationBrowserDistrict ? "active" : ""}" data-district="${district}">
        ${district}
      </button>
    `).join("");

    const builtIds = builtCandidateIds;
    const choices = visibleCandidates.filter((candidate) => {
      if (ignoreBuiltStations && builtIds.has(candidate.id)) return false;
      const districtMatch = stationBrowserDistrict === "全部" || candidate.district === stationBrowserDistrict;
      const normalizedTerm = window.HK_LOCALE?.toSimplified ? window.HK_LOCALE.toSimplified(term) : term;
      const textMatch = !normalizedTerm || `${candidate.name} ${candidate.district} ${candidate.category}`.toLowerCase().includes(normalizedTerm);
      return districtMatch && textMatch;
    }).sort((left, right) => {
      const costDelta = stationCostFor(right) - stationCostFor(left);
      if (costDelta !== 0) return costDelta;
      const densityDelta = (DISTRICT_POPULATION_DENSITY[right.district] || 0) -
        (DISTRICT_POPULATION_DENSITY[left.district] || 0);
      if (densityDelta !== 0) return densityDelta;
      return PINYIN_COLLATOR.compare(left.name, right.name);
    });
    dom.stationChoiceList.innerHTML = choices.length
      ? choices.map((candidate) => {
          const built = builtIds.has(candidate.id);
          const cost = stationCostFor(candidate);
          const impossible = !built && state.cash < cost;
          return `
            <button class="station-choice${built ? " built" : ""}" type="button" data-candidate-id="${candidate.id}"${impossible ? " disabled" : ""}>
              <span class="station-choice-copy">
                <strong>${candidate.name}</strong>
                <small>${candidate.district} · ${candidate.category} · 潜力 ${candidate.demand.toFixed(1)}</small>
              </span>
              <em>${built ? "已建设" : `¥${cost.toLocaleString("zh-CN")}元`}</em>
            </button>
          `;
        }).join("")
      : '<div class="station-choice-empty">没有匹配的站点</div>';
  }

  function renderInspector(renderDetail = true, renderLists = true) {
    dom.lineCount.textContent = state.lines.length;
    dom.stationCount.textContent = state.stations.length;
    dom.waitingCount.textContent = formatCompact(state.stations.reduce((sum, station) => sum + stationWaitingPeople(station), 0));
    renderLineList();
    if (renderLists) {
      renderPressure();
      renderStationFlow();
    }
    if (!renderDetail) return;

    const activeDetailInput =
      document.activeElement instanceof HTMLElement &&
      dom.detailContent.contains(document.activeElement) &&
      ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
    if (state.selected?.type === "train") {
      const line = lineById(state.selected.lineId);
      const train = line?.trains.find((item) => item.id === state.selected.id);
      if (line && train) {
        dom.detailPanel.classList.remove("hidden");
        renderTrainDetail(line, train);
        return;
      }
      state.selected = null;
    }
    if (state.selected?.type === "line") {
      const line = lineById(state.selected.id);
      if (line) {
        dom.detailPanel.classList.remove("hidden");
        if (!activeDetailInput) renderLineDetail(line);
        return;
      }
    }
    if (state.selected?.type === "station") {
      const station = stationById(state.selected.id);
      if (station) {
        dom.detailPanel.classList.remove("hidden");
        renderStationDetail(station);
        return;
      }
    }
    dom.detailPanel.classList.add("hidden");
  }

  function renderTopbar() {
    dom.cash.textContent = formatMoney(state.cash);
    dom.ridership.textContent = formatCompact(state.ridershipToday);
    dom.revenueToday.textContent = formatMoney(state.revenueToday);
    dom.costToday.textContent = formatMoney(state.costToday);
    const net = state.revenueToday - state.costToday;
    dom.netToday.textContent = `${net >= 0 ? "+" : "-"}${formatMoney(Math.abs(net))}`;
    dom.netToday.classList.toggle("negative", net < 0);
    dom.netToday.classList.toggle("positive", net >= 0);
    dom.reputation.textContent = Math.round(state.reputation);
    dom.day.textContent = DAYS[state.dayIndex];
    const hour = Math.floor(state.clockMinutes / 60);
    const minute = Math.floor(state.clockMinutes % 60);
    dom.clock.textContent = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    dom.period.textContent = periodName(state.clockMinutes);
    document.getElementById("pauseBtn").textContent = state.paused ? "▶" : "Ⅱ";
    const speedSlider = document.getElementById("speedSlider");
    const speedInput = document.getElementById("speedInput");
    if (speedSlider) speedSlider.value = String(state.speed);
    if (speedInput && document.activeElement !== speedInput) speedInput.value = String(state.speed);
  }

  function renderAll() {
    renderTopbar();
    renderInspector();
    renderStationBrowser();
    updateDraftUI();
    renderMacauLockPanel();
  }

  function showGameNotice(title, message, eyebrow = "版本提示", buttonText = "知道了", onConfirm = null) {
    dom.comingSoonTitle.textContent = title;
    dom.comingSoonEyebrow.textContent = eyebrow;
    dom.comingSoonText.textContent = message;
    dom.comingSoonOkBtn.textContent = buttonText;
    comingSoonAction = typeof onConfirm === "function" ? onConfirm : null;
    dom.comingSoonModal.classList.remove("hidden");
  }

  function openComingSoon(topic, message = "", eyebrow = "城市扩展") {
    showGameNotice(
      "敬请期待",
      message || `${topic}地图与地铁经营内容正在规划中，后续版本开放。`,
      eyebrow,
      "知道了",
    );
  }

  function closeComingSoon() {
    dom.comingSoonModal.classList.add("hidden");
    comingSoonAction = null;
  }

  function confirmComingSoon() {
    const action = comingSoonAction;
    closeComingSoon();
    action?.();
  }

  function renderMacauLockPanel() {
    if (!dom.macauLockPanel || !dom.unlockMacauBtn) return;
    const visible = isMacauLocked() && visibleAreaKm2() < 1_000;
    dom.macauLockPanel.classList.toggle("hidden", !visible);
    if (!visible) return;
    dom.unlockMacauBtn.textContent = `需要${MACAU_UNLOCK_COST}资金解锁`;
    dom.unlockMacauBtn.disabled = false;
    const point = projectPoint([113.537776, 22.190034]);
    const rect = canvas.getBoundingClientRect();
    const screenX = view.offsetX + point.x * view.scale;
    const screenY = view.offsetY + point.y * view.scale;
    dom.macauLockPanel.style.left = `${clamp(screenX, 86, rect.width - 86)}px`;
    dom.macauLockPanel.style.top = `${clamp(screenY, 46, rect.height - 46)}px`;
  }

  function unlockMacau() {
    if (!isMacauLocked()) return;
    if (state.cash < MACAU_UNLOCK_COST) {
      toast(`资金不足，解锁澳门需要 ${formatMoney(MACAU_UNLOCK_COST)}`, true);
      return;
    }
    state.cash -= MACAU_UNLOCK_COST;
    state.macauUnlocked = true;
    mapLayerSignature = "";
    renderAll();
    saveState();
    showGameNotice(
      "澳门",
      "恭喜您成功解锁澳门",
      "区域解锁",
      "开始规划澳门线路",
      () => setTool("station", false),
    );
  }

  function availableMusicTracks() {
    return MUSIC_TRACKS.filter((track) => track.available);
  }

  function musicTrackById(id) {
    return MUSIC_TRACKS.find((track) => track.id === id) || null;
  }

  function selectedMusicTrack() {
    if (musicMode === "music2" && musicTrackById("music2")?.available) {
      return musicTrackById("music2");
    }
    if (musicMode === "rotation") {
      const tracks = availableMusicTracks();
      const currentIndex = tracks.findIndex((track) => track.id === activeMusicTrackId);
      return tracks[(currentIndex + 1 + tracks.length) % tracks.length] || tracks[0] || null;
    }
    return musicTrackById(musicMode)?.available ? musicTrackById(musicMode) : availableMusicTracks()[0] || null;
  }

  function applyMusicTrack(track) {
    if (!track || !dom.bgMusic) return;
    const source = new URL(track.src, window.location.href).href;
    if (dom.bgMusic.src !== source) dom.bgMusic.src = track.src;
    activeMusicTrackId = track.id;
    dom.bgMusic.loop = musicMode !== "rotation" || availableMusicTracks().length <= 1;
    dom.bgMusic.volume = eventAudioDucking ? MUSIC_VOLUME * 0.4 : MUSIC_VOLUME;
  }

  function playBackgroundMusic() {
    if (!musicEnabled || !started || !dom.bgMusic) return;
    const track = selectedMusicTrack();
    if (!track) return;
    applyMusicTrack(track);
    const playback = dom.bgMusic.play();
    if (playback?.catch) playback.catch(() => {});
  }

  function stopBackgroundMusic() {
    if (!dom.bgMusic) return;
    dom.bgMusic.pause();
  }

  function setMusicEnabled(enabled) {
    musicEnabled = Boolean(enabled);
    localStorage.setItem(MUSIC_SETTING_KEY, musicEnabled ? "1" : "0");
    if (dom.musicToggle) dom.musicToggle.checked = musicEnabled;
    if (musicEnabled) playBackgroundMusic();
    else stopBackgroundMusic();
  }

  function setMusicMode(mode) {
    musicMode = [...MUSIC_TRACKS.map((track) => track.id), "rotation"].includes(mode) ? mode : "music1";
    localStorage.setItem(MUSIC_MODE_SETTING_KEY, musicMode);
    if (dom.musicModeSelect) dom.musicModeSelect.value = musicMode;
    if (musicEnabled && started) {
      stopBackgroundMusic();
      dom.bgMusic.currentTime = 0;
      playBackgroundMusic();
    }
  }

  function handleMusicEnded() {
    if (musicMode !== "rotation" || !musicEnabled || !started) return;
    playBackgroundMusic();
  }

  function setAutoAppendLineSuffix(enabled) {
    autoAppendLineSuffix = Boolean(enabled);
    localStorage.setItem(LINE_SUFFIX_SETTING_KEY, autoAppendLineSuffix ? "1" : "0");
    if (dom.lineSuffixToggle) dom.lineSuffixToggle.checked = autoAppendLineSuffix;
  }

  function applyPassengerModelMode(mode) {
    passengerModelMode = mode === "performance" ? "performance" : "smooth";
    localStorage.setItem(PASSENGER_MODEL_SETTING_KEY, passengerModelMode);
    if (dom.passengerModelSelect) dom.passengerModelSelect.value = passengerModelMode;
    // 切回流畅模式时立刻合并仍在候车的客群；列车上的旧客群会自然出清。
    if (passengerModelMode === "smooth") rerouteAllWaiting(false);
    toast(
      passengerModelMode === "performance"
        ? "已切换为性能模式：每名乘客使用独立对象，线路较多时可能卡顿"
        : "已切换为流畅模式：相同 OD 和路径的客群会合并",
    );
  }

  function confirmPerformancePassengerModel(mode) {
    if (mode !== "performance" || passengerModelMode === "performance") {
      applyPassengerModelMode(mode);
      return;
    }

    const modal = document.createElement("div");
    modal.className = "modal-backdrop";
    modal.innerHTML = `
      <div class="coming-card passenger-model-warning">
        <span class="eyebrow">性能提示</span>
        <h2>切换到逐乘客模型？</h2>
        <p>性能模式会为每名乘客创建独立对象并进行更细粒度模拟。线路、列车和客流较多时，游戏可能明显卡顿甚至暂时无响应。</p>
        <div class="passenger-model-actions">
          <button type="button" data-model-cancel>取消</button>
          <button type="button" class="danger" data-model-confirm>仍要切换</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const cancel = () => {
      if (dom.passengerModelSelect) dom.passengerModelSelect.value = passengerModelMode;
      modal.remove();
    };
    modal.querySelector("[data-model-cancel]").addEventListener("click", cancel);
    modal.querySelector("[data-model-confirm]").addEventListener("click", () => {
      modal.remove();
      applyPassengerModelMode("performance");
    });
    modal.addEventListener("click", (event) => {
      if (event.target === modal) cancel();
    });
  }

  function openSettings() {
    if (dom.musicToggle) dom.musicToggle.checked = musicEnabled;
    if (dom.musicModeSelect) dom.musicModeSelect.value = musicMode;
    if (dom.lineSuffixToggle) dom.lineSuffixToggle.checked = autoAppendLineSuffix;
    if (dom.passengerModelSelect) dom.passengerModelSelect.value = passengerModelMode;
    if (dom.depotToggle) dom.depotToggle.checked = depotModeEnabled;
    dom.settingsModal.classList.remove("hidden");
  }

  function closeSettings() {
    dom.settingsModal.classList.add("hidden");
  }

  function renderHelpContent() {
    const card = dom.helpModal.querySelector(".help-card");
    if (!card) return;
    card.querySelector(".eyebrow").textContent = "轨道交通经营指南";
    card.querySelector("#helpTitle").textContent = "从一条线路开始经营城市";
    card.querySelector(".help-grid").innerHTML = `
      <article>
        <span class="help-number">1</span>
        <h3>建站与画线</h3>
        <p>在「设站」中选择真实候选站；在「画线」中依次连接车站。两站之间点击空白地图可新增线路节点，让线路绕过水域或街区。</p>
      </article>
      <article>
        <span class="help-number">2</span>
        <h3>运营与排班</h3>
        <p>线路详情中可调整颜色、名称、运营时间、发车间隔、运行速度和车型编组。延长线路时先选择要延长的端点。</p>
      </article>
      <article>
        <span class="help-number">3</span>
        <h3>客流与换乘</h3>
        <p>乘客会寻找时间最短的可行路径并自动换乘。站名框变为金色时表示该站位于当前选中线路；红色越深表示候车压力越高。</p>
      </article>
      <article>
        <span class="help-number">4</span>
        <h3>线路维护</h3>
        <p>右键车站可从指定线路删除该站。选中线路后按 N 显示或隐藏节点，再点击红点可删除节点。车库在设置中开启。</p>
      </article>
    `;
    card.querySelector(".help-footnote").textContent =
      "提示：车库开启后，必须为所有已有线路和新线路选择区间；白色黑边三角就是车库位置。";
  }

  function gameLoop(timestamp) {
    try {
      if (
        mapLayerLabelsSuppressed &&
        performance.now() >= labelSuppressedUntil
      ) {
        mapLayerSignature = "";
        mapLayerLabelsSuppressed = false;
      }
      const elapsed = Math.min(0.08, (timestamp - lastFrame) / 1000);
      lastFrame = timestamp;

      if (started && !document.hidden && !state.paused && !helpOpen && dom.introModal.classList.contains("hidden")) {
        simAccumulator += realSecondsToGameMinutes(elapsed, state.speed);
        let guard = 0;
        while (simAccumulator > 0 && guard < 36) {
          const step = Math.min(0.16, simAccumulator);
          simulate(step);
          simAccumulator -= step;
          guard += 1;
        }
      }

      if (!document.hidden && timestamp - lastCanvasRender >= 15) {
        renderCanvas();
        lastCanvasRender = timestamp;
      }

      if (timestamp - lastTopbarRender > 600) {
        renderTopbar();
        lastTopbarRender = timestamp;
      }
      if (timestamp - lastUiRender > 400 && !pointer.down) {
        const inspectorScrollTop = dom.inspectorPanel?.scrollTop || 0;
        const renderLists =
          timestamp - lastListRender > 2_000 &&
          !pressureListHovered &&
          !stationFlowListHovered &&
          !dom.inspectorPanel?.matches(":hover");
        renderInspector(false, renderLists);
        if (dom.inspectorPanel) dom.inspectorPanel.scrollTop = inspectorScrollTop;
        if (renderLists) lastListRender = timestamp;
        lastUiRender = timestamp;
      }
      if (timestamp - lastSave > 12_000) saveState();
    } catch (error) {
      renderRuntimeError(error);
    } finally {
      requestAnimationFrame(gameLoop);
    }
  }

  function resetGame() {
    if (!window.confirm("要清除当前所有线路、车站和经营数据，重新开始吗？")) return;
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_BACKUP_KEY);
    state = createInitialState();
    started = true;
    rebuildNetwork();
    setTool("select");
    renderAll();
    toast("已开始新的广州轨道经营");
  }

  function wireEvents() {
    canvas.addEventListener("mousedown", handleMapDown);
    canvas.addEventListener("mouseup", handleMapUp);
    canvas.addEventListener("mousemove", handleMapMove);
    canvas.addEventListener("mouseleave", () => {
      hoverStationId = null;
      hoverCandidateId = null;
      pointer.down = false;
      pointer.panning = false;
    });
    canvas.addEventListener("wheel", (event) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP;
      try {
        zoomAt(factor, event.clientX, event.clientY);
      } catch (error) {
        renderRuntimeError(error);
      }
    }, { passive: false });
    canvas.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      if (!started || helpOpen || state.tool !== "select") return;
      const point = eventToWorld(event);
      const station = nearestStation(point.x, point.y, Math.max(0.01, 7 / view.scale));
      if (station) openStationLineMenu(station, event);
    });
    document.addEventListener("pointerdown", (event) => {
      if (!event.target.closest("#stationLineMenu")) closeStationLineMenu();
    });

    dom.stationSearch.addEventListener("input", renderStationBrowser);
    dom.ignoreBuiltStations.addEventListener("change", () => {
      ignoreBuiltStations = dom.ignoreBuiltStations.checked;
      renderStationBrowser();
    });
    dom.stationDistrictFilters.addEventListener("click", (event) => {
      const button = event.target.closest("[data-district]");
      if (!button) return;
      stationBrowserDistrict = button.dataset.district;
      renderStationBrowser();
    });
    dom.stationChoiceList.addEventListener("click", (event) => {
      const button = event.target.closest("[data-candidate-id]");
      if (!button) return;
      const candidate = CANDIDATES.find((item) => item.id === button.dataset.candidateId);
      buildOrSelectCandidate(candidate);
    });
    dom.pressureList?.addEventListener("pointerenter", () => {
      pressureListHovered = true;
    });
    dom.pressureList?.addEventListener("pointerleave", () => {
      pressureListHovered = false;
    });
    dom.stationFlowList?.addEventListener("pointerenter", () => {
      stationFlowListHovered = true;
    });
    dom.stationFlowList?.addEventListener("pointerleave", () => {
      stationFlowListHovered = false;
    });
    document.getElementById("closeStationBrowserBtn").addEventListener("click", () => {
      stationBrowserManuallyClosed = true;
      dom.stationBrowser.classList.add("hidden");
    });

    document.querySelectorAll(".tool-btn[data-tool]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.tool === "line") startNewLine();
        else setTool(button.dataset.tool);
      });
    });

    document.getElementById("newLineBtn").addEventListener("click", startNewLine);
    dom.emptyLineCard.addEventListener("click", startNewLine);
    document.getElementById("draftFinishBtn").addEventListener("click", finishDraft);
    document.getElementById("draftCancelBtn").addEventListener("click", cancelDraft);
    document.getElementById("draftUndoBtn").addEventListener("click", undoDraftStation);
    document.getElementById("closeDetailBtn").addEventListener("click", () => {
      state.selected = null;
      renderInspector();
    });
    document.querySelectorAll("[data-coming-city]").forEach((button) => {
      button.addEventListener("click", () => openComingSoon(button.dataset.comingCity));
    });
    document.getElementById("homeBtn").addEventListener("click", () => {
      window.location.href = "home.html";
    });
    document.getElementById("achievementBtn").addEventListener("click", () => {
      openComingSoon("成就系统", "成就系统正在制作中，后续版本开放。", "经营成长");
    });
    document.getElementById("closeComingSoonBtn").addEventListener("click", closeComingSoon);
    document.getElementById("comingSoonOkBtn").addEventListener("click", confirmComingSoon);
    dom.comingSoonModal.addEventListener("click", (event) => {
      if (event.target === dom.comingSoonModal) closeComingSoon();
    });
    dom.unlockMacauBtn?.addEventListener("click", unlockMacau);

    document.getElementById("speedSlider").addEventListener("input", (event) => {
      state.speed = clamp(Number(event.target.value) || 1, 1, 180);
      state.paused = false;
      renderTopbar();
    });
    document.getElementById("speedSlider").addEventListener("change", () => {
      saveState();
      toast(`时间流速已调整为 ${state.speed} 倍`);
    });
    const speedInput = document.getElementById("speedInput");
    const commitSpeedInput = () => {
      const parsed = parseSpeedInput(speedInput.value);
      if (parsed === null) {
        speedInput.value = String(state.speed);
        toast("时间流速必须是 1–180 之间的整数", true);
        return;
      }
      state.speed = parsed;
      state.paused = false;
      renderTopbar();
      saveState();
      toast(`时间流速已调整为 ${state.speed} 倍`);
    };
    speedInput.addEventListener("change", commitSpeedInput);
    speedInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        commitSpeedInput();
        speedInput.blur();
      }
    });
    document.getElementById("pauseBtn").addEventListener("click", () => {
      if (depotSetupQueue.length || depotMoveLineId) {
        toast("请先为所有线路设置车库", true);
        return;
      }
      state.paused = !state.paused;
      renderTopbar();
    });
    document.getElementById("settingsBtn").addEventListener("click", openSettings);
    document.getElementById("closeSettingsBtn").addEventListener("click", closeSettings);
    dom.settingsModal.addEventListener("click", (event) => {
      if (event.target === dom.settingsModal) closeSettings();
    });
    dom.musicToggle.addEventListener("change", () => setMusicEnabled(dom.musicToggle.checked));
    dom.musicModeSelect.addEventListener("change", () => setMusicMode(dom.musicModeSelect.value));
    dom.bgMusic.addEventListener("ended", handleMusicEnded);
    dom.lineSuffixToggle.addEventListener("change", () => setAutoAppendLineSuffix(dom.lineSuffixToggle.checked));
    dom.passengerModelSelect?.addEventListener("change", () => {
      confirmPerformancePassengerModel(dom.passengerModelSelect.value);
    });
    dom.depotToggle?.addEventListener("change", () => {
      setDepotModeEnabled(dom.depotToggle.checked);
      closeSettings();
    });

    document.getElementById("fitMapBtn").addEventListener("click", () => {
      fitView();
      toast("地图已适配当前窗口");
    });
    document.getElementById("zoomInBtn").addEventListener("click", () => {
      const before = view.scale;
      zoomBy(1.35);
      if (before === view.maxScale || view.scale === view.maxScale) toast("当前已是最大放大视野");
    });
    document.getElementById("zoomOutBtn").addEventListener("click", () => {
      zoomBy(1 / 1.35);
      if (view.scale === view.minScale) toast("当前已是广州全图");
    });
    document.getElementById("zoomFitBtn").addEventListener("click", () => {
      fitView();
      toast("地图已适应窗口");
    });
    document.getElementById("helpBtn").addEventListener("click", () => {
      helpOpen = true;
      dom.helpModal.classList.remove("hidden");
    });
    document.getElementById("closeHelpBtn").addEventListener("click", () => {
      helpOpen = false;
      dom.helpModal.classList.add("hidden");
    });
    dom.helpModal.addEventListener("click", (event) => {
      if (event.target === dom.helpModal) {
        helpOpen = false;
        dom.helpModal.classList.add("hidden");
      }
    });
    document.getElementById("resetBtn").addEventListener("click", resetGame);
    document.getElementById("renameConfirmBtn").addEventListener("click", confirmRename);
    document.getElementById("renameCancelBtn").addEventListener("click", closeRenameModal);
    document.getElementById("renameModal").addEventListener("click", (event) => {
      if (event.target === document.getElementById("renameModal")) closeRenameModal();
    });
    document.getElementById("renameInput").addEventListener("keydown", (event) => {
      if (event.key === "Enter") confirmRename();
      if (event.key === "Escape") closeRenameModal();
    });

    document.getElementById("startGameBtn").addEventListener("click", () => {
      dom.introModal.classList.add("hidden");
      started = true;
      lastFrame = performance.now();
      playBackgroundMusic();
      saveState();
      setTimeout(() => dom.hint.classList.add("hidden"), 7000);
    });

    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("beforeunload", saveState);
    window.addEventListener("pagehide", saveState);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") saveState();
    });
    document.addEventListener("keydown", (event) => {
      const editing = event.target instanceof HTMLElement &&
        (["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName) || event.target.isContentEditable);
      if (!editing) {
        const key = event.key.toLowerCase();
        if (key === "n" && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const selectedLine = state.selected?.type === "line"
            ? lineById(state.selected.id)
            : null;
          if (!selectedLine) {
            toast("请先选中一条线路", true);
            return;
          }
          nodeOverlayLineId = nodeOverlayLineId === selectedLine.id ? null : selectedLine.id;
          renderAll();
          toast(
            nodeOverlayLineId
              ? "已显示线路所有节点，按 N 取消"
              : "已隐藏线路节点",
          );
          return;
        }
        const step = event.shiftKey ? 180 : 72;
        const directions = {
          arrowleft: [step, 0], a: [step, 0],
          arrowright: [-step, 0], d: [-step, 0],
          arrowup: [0, step], w: [0, step],
          arrowdown: [0, -step], s: [0, -step]
        };
        if (directions[key]) {
          event.preventDefault();
          panBy(directions[key][0], directions[key][1]);
          return;
        }
      }
      if (event.key === "Escape") {
        if (!document.getElementById("renameModal").classList.contains("hidden")) {
          closeRenameModal();
        } else if (!dom.settingsModal.classList.contains("hidden")) {
          closeSettings();
        } else if (helpOpen) {
          helpOpen = false;
          dom.helpModal.classList.add("hidden");
        } else if (state.draft) {
          cancelDraft();
        } else if (state.selected) {
          state.selected = null;
          renderInspector();
        }
      }
      if (event.key === "Enter" && state.draft) finishDraft();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveState();
        toast("进度已保存");
      }
    });
  }

  function init() {
    window.addEventListener("sinorail-language-change", () => {
      mapLayerSignature = "";
    });
    const hadSave = loadState();
    const draftUndoButton = document.getElementById("draftUndoBtn");
    if (draftUndoButton) draftUndoButton.textContent = "撤销上一个节点/车站";
    wireEvents();
    renderHelpContent();
    resizeCanvas();
    renderAll();
    const params = new URLSearchParams(window.location.search);
    if (PREVIEW && params.get("tool")) {
      if (params.get("tool") === "line") startNewLine();
      else setTool(params.get("tool"));
    }
    if (PREVIEW && params.get("focus")) {
      const candidate = CANDIDATES.find((item) => item.name === params.get("focus"));
      if (candidate) {
        const previewArea = Number(params.get("area"));
        view.scale = previewArea > 0
          ? scaleForVisibleArea(previewArea)
          : params.get("zoom") === "max"
            ? view.maxScale
            : Math.max(view.minScale * 8, view.scale);
        focusStation(candidate);
      }
    }
    if (hadSave || PREVIEW) {
      dom.introModal.classList.add("hidden");
      started = true;
      musicGestureArmed = true;
      document.addEventListener("pointerdown", () => {
        if (started && musicEnabled) playBackgroundMusic();
      }, { once: true, capture: true });
      setTimeout(() => dom.hint.classList.add("hidden"), 5500);
    } else {
      state.paused = false;
      started = false;
    }
    if (depotModeEnabled) {
      const missingDepots = state.lines
        .filter((line) => line.stations.length >= 2 && !line.depot)
        .map((line) => line.id);
      if (missingDepots.length) requestDepotForLines(missingDepots);
    }
    requestAnimationFrame(gameLoop);
    if (SELF_TEST) runSelfTest();
  }

  function runSelfTest() {
    const results = [];
    const check = (name, condition, detail) => {
      results.push({ name, pass: Boolean(condition), detail });
    };

    try {
      state = createInitialState();
      state.cash = START_CASH;
      state.stations = [];
      state.lines = [];
      state.dayIndex = 0;
      state.clockMinutes = 390;
      started = true;
      dom.introModal.classList.add("hidden");
      check("vector_map_loaded", MAP?.districts?.length >= 11 && CANDIDATES.length >= 250, `districts=${MAP?.districts?.length}, candidates=${CANDIDATES.length}`);
      check("excel_station_data_loaded", Object.keys(EXCEL_STATION_DATA?.stations || {}).length === 296 && CANDIDATES.length >= 315, `xlsx=${Object.keys(EXCEL_STATION_DATA?.stations || {}).length}, candidates=${CANDIDATES.length}`);
      const townCandidates = CANDIDATES.filter((candidate) => candidate.sourceType === "township");
      check("town_candidates_loaded", townCandidates.length === 122 && new Set(townCandidates.map((candidate) => candidate.name)).size === 122 && townCandidates.every((candidate) => !/(街道|镇)$/u.test(candidate.name)), `towns=${townCandidates.length}, unique=${new Set(townCandidates.map((candidate) => candidate.name)).size}`);
      check("town_candidates_have_remote_demand", townCandidates.some((candidate) => candidate.demand < 1) && townCandidates.every((candidate) => candidate.isOpen === false), `low=${townCandidates.filter((candidate) => candidate.demand < 1).length}`);
      const corridorCandidates = CANDIDATES.filter((candidate) => candidate.sourceType === "transit-corridor");
      const universityCandidates = CANDIDATES.filter((candidate) => candidate.sourceType === "university");
      check("transport_education_candidates_loaded", corridorCandidates.length === 13 && universityCandidates.length === 20, `corridor=${corridorCandidates.length}, university=${universityCandidates.length}`);
      check("transport_candidates_are_not_brt_system", corridorCandidates.every((candidate) => !/BRT/i.test(candidate.category) && !/BRT/i.test(candidate.name)), "metro candidates only");
      check("university_potential_scales_with_campus", universityCandidates.find((candidate) => candidate.name === "广工")?.demand > universityCandidates.find((candidate) => candidate.name === "广职大")?.demand, "student scale");
      const lowDotProbe = { demand: 1.1, district: "天河" };
      const demand12Probe = { demand: 1.21, district: "天河" };
      const demand17Probe = { demand: 1.71, district: "天河" };
      const demand22Probe = { demand: 2.21, district: "天河" };
      const demand18Probe = { demand: 1.81, district: "天河" };
      const remoteLowProbe = { demand: 0.7, district: "从化" };
      const lowestProbe = { demand: 0.8, district: "白云", lat: 23.1 };
      const regionalNameProbes = [
        { demand: 0.7, district: "番禺", lat: 22.95 },
        { demand: 0.7, district: "增城", lat: 23.3 },
        { demand: 0.7, district: "白云", lat: 23.2377 },
        { demand: 0.7, district: "黄埔", lat: 23.125 },
        { demand: 0.7, district: "天河", lat: 23.1713 }
      ];
      check(
        "candidate_zoom_filters",
        shouldShowCandidateDot(lowDotProbe, 599, 1) &&
        shouldShowCandidateName(lowDotProbe, 599) &&
        shouldShowCandidateDot(lowDotProbe, 600, 1) &&
        shouldShowCandidateDot(remoteLowProbe, 600, 1) &&
        shouldShowCandidateName(demand18Probe, 600) &&
        shouldShowCandidateName(remoteLowProbe, 600) &&
        regionalNameProbes.every((candidate) => shouldShowCandidateName(candidate, 600)) &&
        !shouldShowCandidateName({ demand: 0.7, district: "白云", lat: 23.2375 }, 600) &&
        !shouldShowCandidateName({ demand: 0.7, district: "黄埔", lat: 23.1248 }, 600) &&
        !shouldShowCandidateName({ demand: 0.7, district: "天河", lat: 23.1711 }, 600) &&
        !shouldShowCandidateName(lowDotProbe, 600) &&
        !shouldShowCandidateName(lowDotProbe, 900) &&
        shouldShowCandidateDot(demand12Probe, 900, 1) &&
        !shouldShowCandidateDot(lowDotProbe, 900, 1) &&
        shouldShowCandidateDot(lowestProbe, 900, 1) &&
        shouldShowCandidateName(lowestProbe, 900) &&
        shouldShowCandidateDot(demand17Probe, 1_300, 1) &&
        !shouldShowCandidateDot(demand12Probe, 1_300, 1) &&
        shouldShowCandidateDot(lowestProbe, 1_300, 1) &&
        shouldShowCandidateName(lowestProbe, 1_300) &&
        shouldShowCandidateDot(demand22Probe, 2_000, 1) &&
        !shouldShowCandidateDot(demand17Probe, 2_000, 1) &&
        !shouldShowCandidateDot(lowestProbe, 2_000, 1) &&
        !shouldShowCandidateName(lowestProbe, 2_000) &&
        !shouldShowCandidateDot(demand22Probe, 3_001, 1) &&
        !shouldShowCandidateName(demand22Probe, 3_001),
        "six-tier visibility rules",
      );
      const ershaCandidate = CANDIDATES.find((candidate) => candidate.name === "二沙岛");
      check("ersha_coordinate_from_excel", Math.abs(ershaCandidate?.lon - 113.298585) < 0.000001 && Math.abs(ershaCandidate?.lat - 23.112496) < 0.000001, `${ershaCandidate?.lon},${ershaCandidate?.lat}`);

      const firstNames = ["广州东站", "林和西", "体育西路", "珠江新城", "广州塔", "客村"];
      startNewLine();
      for (const name of firstNames) {
        const candidate = CANDIDATES.find((item) => item.name === name);
        const station = stationForCandidateOrCreate(candidate);
        addStationToDraft(station);
      }
      finishDraft();

      const secondNames = ["客村", "广州塔", "珠江新城", "杨箕", "东山口", "公园前"];
      startNewLine();
      for (const name of secondNames) {
        const station = state.stations.find((item) => item.name === name)
          || stationForCandidateOrCreate(CANDIDATES.find((item) => item.name === name));
        addStationToDraft(station);
      }
      finishDraft();

      const transfer = state.stations.find((item) => item.name === "珠江新城");
      check("two_lines_created", state.lines.length === 2, `lines=${state.lines.length}`);
      check("stations_created", state.stations.length === 9, `stations=${state.stations.length}`);
      check("transfer_detected", stationLines(transfer.id).length === 2, `lines_at_transfer=${stationLines(transfer.id).length}`);
      check("trains_rebuilt", state.lines.every((line) => line.trains.length > 0), `trains=${state.lines.map((line) => line.trains.length).join(",")}`);
      const grandTheatreCandidate = CANDIDATES.find((candidate) => candidate.name === "大剧院");
      const grandTheatreHit = nearestBuildableHit(grandTheatreCandidate.x, grandTheatreCandidate.y, 50);
      check("close_station_candidate_priority", grandTheatreHit?.type === "candidate" && grandTheatreHit.candidate.id === grandTheatreCandidate.id, `hit=${grandTheatreHit?.type}:${grandTheatreHit?.station?.name || grandTheatreHit?.candidate?.name}`);
      const loopDraftProbe = { stationIds: ["a", "b", "c"] };
      check("loop_click_start_detection", closesDraftLoop(loopDraftProbe, "a") && !closesDraftLoop(loopDraftProbe, "b") && !closesDraftLoop({ stationIds: ["a", "b"] }, "a"), "start station closes loop");

      const testLine = state.lines[0];
      testLine.interval = 3;
      rebuildTrains(testLine);
      rerouteAllWaiting();
      check("headway_applied", testLine.interval === 3 && testLine.trains.length > 0, `interval=${testLine.interval}, trains=${testLine.trains.length}`);
      testLine.interval = 2;
      testLine.speedKmh = 80;
      rebuildTrains(testLine);
      check("two_minute_schedule", testLine.scheduleHeadway <= 2.000001, `actual=${testLine.scheduleHeadway.toFixed(3)}, trains=${testLine.trains.length}`);
      const loopWasEnabled = testLine.isLoop;
      testLine.isLoop = true;
      rebuildTrains(testLine);
      check("loop_cycle_uses_closed_route", getLineCycle(testLine).length === testLine.stations.length, `cycle=${getLineCycle(testLine).length}, stations=${testLine.stations.length}`);
      testLine.isLoop = loopWasEnabled;
      testLine.interval = 3;
      rebuildTrains(testLine);
      check("formation_capacity", testLine.trains.every((train) => train.capacity === testLine.cars * TRAIN_TYPES.B.carCapacity), `cars=${testLine.cars}, capacity=${testLine.trains[0]?.capacity}`);
      testLine.trainType = "A";
      testLine.cars = 8;
      rebuildTrains(testLine);
      check("eight_car_a_formation", testLine.trains.every((train) => train.capacity === 2_480), `capacity=${testLine.trains[0]?.capacity}`);
      testLine.trainType = "B";
      testLine.cars = 6;
      rebuildTrains(testLine);
      const sixCarBCost = lineOperatingCostPerMinute(testLine);
      testLine.trainType = "A";
      rebuildTrains(testLine);
      const sixCarACost = lineOperatingCostPerMinute(testLine);
      check("formation_affects_cost", sixCarACost > sixCarBCost, `A=${sixCarACost.toFixed(1)}, B=${sixCarBCost.toFixed(1)}`);
      testLine.trainType = "B";
      rebuildTrains(testLine);
      check("station_cost_scales", stationCostFor({ demand: 2.8 }) > stationCostFor({ demand: 1.2 }), `sportsWest=${stationCostFor({ demand: 2.8 })}`);
      const sportsWestStation = state.stations.find((station) => station.name === "体育西路");
      check("sports_west_daily_demand", sportsWestStation.dailyDemand >= 330_000, `daily=${sportsWestStation.dailyDemand}`);

      const cashBeforeOperation = state.cash;
      for (let i = 0; i < 1500; i += 1) simulate(0.16);
      const waiting = state.stations.reduce((sum, station) => sum + stationWaitingPeople(station), 0);
      check("passengers_generated", waiting > 0, `waiting=${waiting}`);
      check("passengers_delivered", state.ridershipToday > 0, `ridership=${state.ridershipToday}`);
      check("clock_advanced", state.clockMinutes > 390, `clock=${state.clockMinutes.toFixed(1)}`);
      check("operating_cashflow_tracked", state.revenueToday >= 0 && state.costToday > 0, `revenue=${Math.round(state.revenueToday)}, cost=${Math.round(state.costToday)}, cashDelta=${Math.round(state.cash - cashBeforeOperation)}`);
      check("canvas_rendered", canvas.width > 0 && canvas.height > 0, `${canvas.width}x${canvas.height}`);
      mapLayerSignature = "";
      ensureMapLayer();
      check("vector_map_paths_ready", cachedMapPathCount >= 100, `cachedPaths=${cachedMapPathCount}`);

      const rect = canvas.getBoundingClientRect();
      const scaleBefore = view.scale;
      zoomAt(1.6, rect.left + rect.width / 2, rect.top + rect.height / 2);
      check("zoom_works", view.scale > scaleBefore, `scale=${view.scale.toFixed(3)}`);
      const offsetBefore = view.offsetY;
      panBy(0, 35);
      let panChanged = view.offsetY !== offsetBefore;
      if (!panChanged) {
        const beforeReversePan = view.offsetY;
        panBy(0, -70);
        panChanged = view.offsetY !== beforeReversePan;
      }
      const keyboardOffsetBefore = view.offsetY;
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
      let keyboardPanChanged = view.offsetY !== keyboardOffsetBefore;
      if (!keyboardPanChanged) {
        const beforeReverseKey = view.offsetY;
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
        keyboardPanChanged = view.offsetY !== beforeReverseKey;
      }
      fitView();
      check("full_map_minimum", Math.abs(view.scale - view.minScale) < 0.000001, `scale=${view.scale.toFixed(4)}`);
      zoomAt(1000, rect.left + rect.width / 2, rect.top + rect.height / 2);
      const maxArea = visibleAreaKm2();
      check("max_view_about_one_km2", maxArea >= 0.9 && maxArea <= 1.1, `area=${maxArea.toFixed(3)}km2, scale=${view.scale.toFixed(2)}`);
      check("smooth_zoom_step_quantity", Math.abs(Math.log(WHEEL_ZOOM_STEP) / Math.log(1.22) - 1 / 3) < 0.01, `step=${WHEEL_ZOOM_STEP}`);
      check("stations_are_candidates", state.stations.every((station) => Boolean(station.candidateId)), `generic=${state.stations.filter((station) => !station.candidateId).length}`);
      fitView();

      renderAll();
      check("formation_controls", dom.detailContent.querySelectorAll("[data-cars]").length === FORMATIONS.length, `buttons=${dom.detailContent.querySelectorAll("[data-cars]").length}`);
      check("train_type_controls", dom.detailContent.querySelectorAll("[data-train-type]").length === Object.keys(TRAIN_TYPES).length, `types=${dom.detailContent.querySelectorAll("[data-train-type]").length}`);
      check("service_time_controls", dom.detailContent.querySelectorAll('input[type="time"]').length === 2, `timeInputs=${dom.detailContent.querySelectorAll('input[type="time"]').length}`);
      const lineNameEditor = document.getElementById("lineNameInput");
      check("line_name_editor", Boolean(lineNameEditor) && Boolean(document.getElementById("saveLineNameBtn")) && Boolean(document.getElementById("lineColorInput")) && Boolean(document.getElementById("lineSuffixToggle")), "line name editor");
      lineNameEditor.focus();
      renderInspector();
      check("line_name_editor_available", Boolean(lineNameEditor && document.getElementById("saveLineNameBtn")), `active=${document.activeElement?.id}`);
      lineNameEditor.blur();
      const suffixSettingBefore = autoAppendLineSuffix;
      setAutoAppendLineSuffix(true);
      const suffixAdded = normalizeEditedLineName("机场快") === "机场快线";
      const suffixKept = normalizeEditedLineName("机场快线") === "机场快线";
      const numericSuffixAdded = normalizeEditedLineName("101") === "101号线";
      const mixedSuffixAdded = normalizeEditedLineName("A1") === "A1线";
      setAutoAppendLineSuffix(false);
      const suffixDisabled = normalizeEditedLineName("机场快") === "机场快";
      setAutoAppendLineSuffix(suffixSettingBefore);
      check("line_name_suffix_setting", suffixAdded && suffixKept && numericSuffixAdded && mixedSuffixAdded && suffixDisabled, `add=${suffixAdded}, keep=${suffixKept}, numeric=${numericSuffixAdded}, mixed=${mixedSuffixAdded}, off=${suffixDisabled}`);
      const lineSpeedControl = document.getElementById("lineSpeedSlider");
      check("line_speed_60_to_180", lineSpeedControl?.min === "60" && lineSpeedControl?.max === "180" && lineSpeedControl?.step === "10", `min=${lineSpeedControl?.min}, max=${lineSpeedControl?.max}, step=${lineSpeedControl?.step}`);
      check("loop_line_control", Boolean(document.getElementById("toggleLoopBtn")), "toggleLoopBtn");
      check("train_ease_in_out", trainVisualProgress(0) === 0 && trainVisualProgress(1) === 1 && trainVisualProgress(0.1) < 0.1 && trainVisualProgress(0.9) > 0.9, `p10=${trainVisualProgress(0.1).toFixed(3)}, p90=${trainVisualProgress(0.9).toFixed(3)}`);
      const passengerCohorts = state.stations.flatMap((station) => station.waiting);
      const validCohorts = passengerCohorts.every(
        (passenger) => Number.isInteger(passenger.count) && passenger.count >= 1,
      );
      check(
        "aggregate_passenger_cohorts",
        validCohorts && passengerCohorts.length <= state.stations.length * 40,
        `cohorts=${passengerCohorts.length}, stations=${state.stations.length}`,
      );
      const trainProbe = state.lines[0]?.trains[0];
      const trainProbePosition = trainProbe ? trainWorldState(state.lines[0], trainProbe) : null;
      const trainHitProbe = trainProbePosition ? hitTestTrain(trainProbePosition.x, trainProbePosition.y, 5) : null;
      check("train_click_hit_test", Boolean(trainHitProbe?.line) && trainHitProbe.train.id === trainProbe.id, `train=${trainProbe?.id}`);
      const builtCandidateId = state.stations[0].candidateId;
      ignoreBuiltStations = true;
      dom.ignoreBuiltStations.checked = true;
      renderStationBrowser();
      const builtStillVisible = Boolean(dom.stationChoiceList.querySelector(`[data-candidate-id="${builtCandidateId}"]`));
      ignoreBuiltStations = false;
      dom.ignoreBuiltStations.checked = false;
      renderStationBrowser();
      check("ignore_built_station_filter", !builtStillVisible, `visible=${builtStillVisible}`);
      check("background_music_config", Boolean(dom.bgMusic) && dom.bgMusic.loop && Math.abs(dom.bgMusic.volume - MUSIC_VOLUME) < 0.001 && dom.bgMusic.paused, `loop=${dom.bgMusic?.loop}, volume=${dom.bgMusic?.volume}, paused=${dom.bgMusic?.paused}`);
      openSettings();
      check("music_settings_modal", !dom.settingsModal.classList.contains("hidden") && Boolean(document.getElementById("settingsBtn")) && Boolean(dom.musicToggle), "settings");
      closeSettings();
      state.speed = 180;
      renderTopbar();
      const speedTextInput = document.getElementById("speedInput");
      check("speed_slider_1_to_180", document.getElementById("speedSlider").min === "1" && document.getElementById("speedSlider").max === "180" && speedTextInput.value === "180", speedTextInput.value);
      check("one_x_is_real_time", Math.abs(realSecondsToGameMinutes(60, 1) - 1) < 0.000001 && Math.abs(realSecondsToGameMinutes(60, 180) - 180) < 0.000001, "60s");
      check("speed_input_validation", parseSpeedInput("1") === 1 && parseSpeedInput("180") === 180 && parseSpeedInput("1.5") === null && parseSpeedInput("0") === null && parseSpeedInput("181") === null, "integer 1-180");
      state.speed = 4;
      renderTopbar();
      check("finance_metrics", Boolean(dom.revenueToday?.textContent && dom.costToday?.textContent && dom.netToday?.textContent), `net=${dom.netToday?.textContent}`);
      const expectedOfficialColors = OFFICIAL_PALETTE_ROW_SIZES.reduce((sum, size) => sum + size, 0);
      check("line_color_palette", OFFICIAL_LINE_COLORS.length === expectedOfficialColors && EXTRA_LINE_COLORS.length === 31 && EXTRA_COLOR_NAMES.length === 31 && LINE_COLORS.length === expectedOfficialColors + 31, `official=${OFFICIAL_LINE_COLORS.length}, extra=${EXTRA_LINE_COLORS.length}, names=${EXTRA_COLOR_NAMES.length}, total=${LINE_COLORS.length}`);
      const officialColorMap = Object.fromEntries(OFFICIAL_LINE_COLORS.map((item) => [item.line, item.color]));
      const officialColorsCorrect = CITY_ID === "nanchang"
        ? officialColorMap["1"] === "#C8102E" &&
          officialColorMap["2"] === "#FFC72C" &&
          officialColorMap["3"] === "#0079C3" &&
          officialColorMap["4"] === "#00A651" &&
          officialColorMap["5"] === "#F58220" &&
          officialColorMap["6"] === "#6F2C91"
        : officialColorMap["11"] === "#FFB40C" && officialColorMap.APM === "#00B5E2";
      check(
        "official_line_colors_correct",
        officialColorsCorrect,
        CITY_ID === "nanchang"
          ? `1=${officialColorMap["1"]}, 2=${officialColorMap["2"]}, 3=${officialColorMap["3"]}, 4=${officialColorMap["4"]}, 5=${officialColorMap["5"]}, 6=${officialColorMap["6"]}`
          : `11=${officialColorMap["11"]}, APM=${officialColorMap.APM}`,
      );
      check("palette_row_sizes", OFFICIAL_PALETTE_ROW_SIZES.every((size) => size > 0), OFFICIAL_PALETTE_ROW_SIZES.join(","));
      const draftBeforePaletteTest = state.draft;
      state.draft = { mode: "new", lineId: null, color: LINE_COLORS[0], stationIds: [] };
      updateColorPicker();
      const officialPaletteRows = [...dom.draftColors.querySelectorAll(".palette-group-official .color-row")];
      const otherPaletteRows = [...dom.draftColors.querySelectorAll(".palette-group-other .color-row")];
      const renderedPaletteRows = OFFICIAL_PALETTE_ROW_SIZES.map((rowSize, rowIndex) =>
        rowSize + otherPaletteRows[rowIndex].children.length
      );
      const expectedCombinedRows = OFFICIAL_PALETTE_ROW_SIZES.map((size, index) => size + EXTRA_PALETTE_ROW_SIZES[index]).join(",");
      check("palette_rendered_three_rows", renderedPaletteRows.join(",") === expectedCombinedRows, renderedPaletteRows.join(","));
      check("palette_group_titles", dom.draftColors.querySelector(".palette-group-official .palette-group-title")?.textContent === (CITY_THEME.officialPaletteTitle || "广州地铁线路标识色") && dom.draftColors.querySelector(".palette-group-other .palette-group-title")?.textContent === "其他颜色", "palette groups");
      check("palette_official_columns", officialPaletteRows.every((row, index) => row.children.length === OFFICIAL_PALETTE_ROW_SIZES[index]), officialPaletteRows.map((row) => row.children.length).join(","));
      check("palette_other_row_sizes", otherPaletteRows.map((row) => row.children.length).join(",") === "10,11,10", otherPaletteRows.map((row) => row.children.length).join(","));
      check("palette_second_row_red", otherPaletteRows[1].children[0].style.getPropertyValue("--swatch-color").toLowerCase() === "#d71920", otherPaletteRows[1].children[0].style.getPropertyValue("--swatch-color"));
      state.draft = draftBeforePaletteTest;
      updateColorPicker();
      check("ten_congestion_levels", congestionLevel(0) === 1 && congestionLevel(9_999) === 10 && new Set(CONGESTION_COLORS).size === 10, `levels=${congestionLevel(0)}-${congestionLevel(9_999)}`);
      check("congestion_ring_visibility_limit", !shouldShowCongestionRings(1_501) && shouldShowCongestionRings(1_500), "1500km2 cutoff");
      check("station_name_visibility_limit", shouldShowStationNames(3_000) && !shouldShowStationNames(3_001), "3000km2 cutoff");
      check("daily_flow_reset_at_2am", !shouldResetDailyFlow(119, 1, 0) && shouldResetDailyFlow(120, 1, 0), "02:00 reset");
      const stateBeforeResetProbe = state;
      const accumulatorBeforeResetProbe = passengerAccumulator;
      state = createInitialState();
      state.clockMinutes = 1_439;
      state.ridershipToday = 7;
      rollDayIfNeeded();
      state.clockMinutes = 1_440;
      rollDayIfNeeded();
      const midnightRollover = state.clockMinutes === 0 && state.dayIndex === 1 && state.ridershipToday === 7;
      state.clockMinutes = 120;
      rollDayIfNeeded();
      const flowClearsAtTwo = state.ridershipToday === 0 && state.clockMinutes === 120 && state.lastFlowResetDay === 1;
      state = stateBeforeResetProbe;
      passengerAccumulator = accumulatorBeforeResetProbe;
      check("calendar_day_rolls_at_midnight", midnightRollover, `midnight=${midnightRollover}`);
      check("daily_flow_actual_reset", flowClearsAtTwo, `cleared=${flowClearsAtTwo}`);
      check("aggregate_demand_model_calibrated", Math.abs(DEMAND_GENERATION_SCALE - 0.25081) < 0.000001, `scale=${DEMAND_GENERATION_SCALE}`);
      const districtColors = new Map(MAP.districts.map((district) => [district.name, district.color]));
      const genericRiverIslands = MAP.landIslands.filter((island) => isGenericRiverIsland(island.name));
      check("river_center_islands_keep_district_color", genericRiverIslands.length > 0 && genericRiverIslands.every((island) => island.color === districtColors.get(island.district)), `islands=${genericRiverIslands.length}`);
      check("pressure_lists_all_stations", dom.pressureList.querySelectorAll(".pressure-row").length === state.stations.filter((station) => stationLines(station.id).length).length, `rows=${dom.pressureList.querySelectorAll(".pressure-row").length}`);
      check("daily_flow_lists_all_stations", dom.stationFlowList.querySelectorAll(".station-flow-row").length === state.stations.filter((station) => stationLines(station.id).length).length, `rows=${dom.stationFlowList.querySelectorAll(".station-flow-row").length}`);
      check("home_button", document.getElementById("homeBtn")?.textContent === "返回首页", document.getElementById("homeBtn")?.textContent);
      document.getElementById("achievementBtn").click();
      check("achievement_entry", !dom.comingSoonModal.classList.contains("hidden") && dom.comingSoonText.textContent.includes("成就系统") && dom.comingSoonEyebrow.textContent === "经营成长", dom.comingSoonText.textContent);
      closeComingSoon();
      saveState();
      const compactSaveRaw = localStorage.getItem(SAVE_KEY);
      const compactSave = compactSaveRaw ? JSON.parse(compactSaveRaw) : null;
      check(
        "compact_persistent_save",
        Boolean(compactSave?.stations?.length) &&
          compactSave.stations.every((station) => !Object.prototype.hasOwnProperty.call(station, "waiting")) &&
          compactSaveRaw.length < 1_000_000,
        `bytes=${compactSaveRaw?.length || 0}`
      );
      check("island_special_cases", MAP.landIslands.some((island) => island.name === "海心沙" && island.district === "天河区") && MAP.landIslands.some((island) => island.name === "二沙岛" && island.district === "越秀区") && MAP.landIslands.some((island) => island.name === "官洲岛" && island.district === "海珠区") && ershaCandidate?.district === "越秀", "海心沙/二沙岛/官洲岛");
      window.setTimeout(() => {
        const summary = {
          pass: results.every((item) => item.pass),
          results,
          state: {
            lines: state.lines.length,
            stations: state.stations.length,
            waiting,
            ridership: state.ridershipToday,
            transfers: state.transfersToday,
            reputation: Math.round(state.reputation),
            cash: Math.round(state.cash)
          }
        };
        document.title = summary.pass ? "SELFTEST PASS" : "SELFTEST FAIL";
        const output = document.createElement("pre");
        output.id = "selftest-output";
        output.textContent = JSON.stringify(summary, null, 2);
        output.style.cssText = "position:fixed;inset:20px;background:white;color:black;z-index:9999;padding:20px;overflow:auto";
        document.body.appendChild(output);
      }, 0);
    } catch (error) {
      const output = document.createElement("pre");
      output.id = "selftest-output";
      output.textContent = JSON.stringify({ pass: false, error: error.stack || String(error), results }, null, 2);
      document.body.appendChild(output);
      document.title = "SELFTEST ERROR";
    }
  }

  window.addEventListener("error", (event) => {
    console.error("游戏运行错误", event.error || event.message);
  });

  init();
})();
