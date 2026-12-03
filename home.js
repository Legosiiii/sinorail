(() => {
  "use strict";

  const canvas = document.getElementById("chinaMap");
  const ctx = canvas.getContext("2d");
  const shell = document.getElementById("homeShell");
  const tint = document.getElementById("cityTint");
  const tip = document.getElementById("cityTip");
  const selectionTitle = document.getElementById("citySelectionTitle");
  const selectionDescription = document.getElementById("citySelectionDescription");
  const cityList = document.getElementById("cityList");
  const cityEnterPanel = document.getElementById("cityEnterPanel");
  const cityEnterLabel = document.getElementById("cityEnterLabel");
  const cityStationCount = document.getElementById("cityStationCount");
  const enterCityBtn = document.getElementById("enterCityBtn");
  const cityAudio = document.getElementById("cityAudio");
  const homeMusic = document.getElementById("homeMusic");
  const homeSettingsBtn = document.getElementById("homeSettingsBtn");
  const homeSettingsPanel = document.getElementById("homeSettingsPanel");
  const homeMusicToggle = document.getElementById("homeMusicToggle");
  const modal = document.getElementById("comingSoonModal");
  const modalText = document.getElementById("comingSoonText");
  const SHARED_MUSIC_SETTING_KEY = "zhujiang-pulse-music-enabled-v1";
  const HOME_MUSIC_VOLUME = 0.15;
  let homeMusicEnabled = localStorage.getItem(SHARED_MUSIC_SETTING_KEY) !== "0";
  let homeMusicGestureArmed = false;
  const data = window.CHINA_MAP_DATA;
  if (window.CITY_HOME_EXTENSIONS?.features?.length) {
    const existingIds = new Set(data.cities.features.map((feature) => String(feature.properties.id)));
    data.cities.features.push(
      ...window.CITY_HOME_EXTENSIONS.features.filter(
        (feature) => !existingIds.has(String(feature.properties.id)),
      ),
    );
  }

  const CITY_META = {
    "440100": { name: "广州", color: "#D8C37A", playable: true, page: "guangzhou.html", audio: "city-guangzhou.mp3" },
    "440400": {
      name: "珠海—澳门",
      color: "#B6A08A",
      playable: true,
      page: "zhuhai-macau.html",
      audio: "city-zhuhai-macau.mp3",
    },
    "350500": { name: "泉州", color: "#D94B3D", playable: true, page: "quanzhou.html", audio: "city-quanzhou.mp3", volume: 0.238 },
    "420100": { name: "武汉", color: "#F0B7C8", playable: true, page: "wuhan.html", audio: "city-wuhan.mp3" },
    "442000": { name: "中山", color: "#44A8D6", playable: true, page: "zhongshan.html", audio: "city-zhongshan.mp3" },
    "360100": { name: "南昌", color: "#D53B2F", playable: true, page: "nanchang.html", audio: "city-nanchang.mp3", volume: 0.2788 },
    "320500": { name: "苏州", color: "#777B78", playable: false, audio: "city-suzhou.mp3", volume: 0.2788 },
    "441900": { name: "东莞", color: "#F2D34B", playable: false, audio: "city-dongguan.mp3" },
    "440300": { name: "深圳", color: "#009943", playable: false, audio: "city-shenzhen.mp3" },
    "810000": { name: "香港", color: "#C8B7E6", playable: true, page: "hongkong.html", audio: "city-hongkong.mp3" },
    "440600": { name: "佛山", color: "#8E1F2F", playable: false, audio: "city-foshan.mp3" }
  };
  const CITY_DESCRIPTION = {
    "440100": "使用高效的地铁网络连接这座拥有最庞大周末客流的城市，你需要发挥自己的想象力，方便珠江两岸居民的出行。除了早茶茶楼里的人声鼎沸，你还会发觉这座城市娱乐生活的丰富性。",
    "440400": "在珠海与澳门之间规划一套跨城轨道网络，连接香洲、横琴、澳门半岛与路氹。海岸、口岸和跨境客流会让线路组织变得复杂，也会让两座城市真正连成一体。",
    "350500": "为这座闻名的历史古城提供快捷的轨道服务，你需要连接古色古香的主城区和晋江、石狮等地众多繁忙的工业区。最后，要注意提防夏季频发的台风天气。",
    "420100": "为这座繁忙的万湖之城建造高效的轨道交通系统，以最快的速度穿梭长江、汉江两岸，往返武昌、汉口和汉阳三地。在有烟火气的市场里，你还会看到不少大学生的身影。",
    "810000": "使用精密而繁忙的地铁系统覆盖香港岛、九龙及新界三地及诸多海岛，连接密集居民区、金融区、口岸和主要商业区。为满足这座城市的快节奏生活，地铁系统需保持高效、准时和便捷。最后，要注意骤变的天气和频发的短时强降水。",
    "442000": "为这座南海边上的河网密集工业城市建造便利的地铁网络。这座城市使用镇街建制，人口密集，没有单一超级市中心，而是在全域范围内百花齐放。最好的是走在孙文西路，一边欣赏南洋风格骑楼，一边感受慢生活。",
    "360100": "在赣江两岸为南昌搭建一张高效轨道网络，串联老城商圈、红谷滩新城、瑶湖与周边大学城。让跨江通勤和周末出行都更加从容。",
    "320500": "敬请期待",
    "441900": "敬请期待",
    "440300": "敬请期待",
    "440600": "敬请期待"
  };

  const view = {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    minScale: 1.2,
    maxScale: 10
  };
  let baseWidth = 0;
  let baseHeight = 0;
  let baseScale = 1;
  let bounds = null;
  let focusCenter = null;
  let nationPath = null;
  let cities = [];
  let hoveredCity = null;
  let selectedCity = null;
  let cityAnimationFrame = 0;
  let cityAnimationToken = 0;
  let renderQueued = false;
  const pointer = {
    down: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function forEachPosition(geometry, callback) {
    if (!geometry) return;
    if (geometry.type === "GeometryCollection") {
      for (const child of geometry.geometries || []) forEachPosition(child, callback);
      return;
    }
    const visit = (value) => {
      if (Array.isArray(value) && typeof value[0] === "number") {
        callback(value);
      } else if (Array.isArray(value)) {
        for (const item of value) visit(item);
      }
    };
    visit(geometry.coordinates);
  }

  function projectLon(lon) {
    return (lon - bounds.west) * baseScale + (canvas.clientWidth - baseWidth) / 2;
  }

  function projectLat(lat) {
    return (bounds.north - lat) * baseScale + (canvas.clientHeight - baseHeight) / 2;
  }

  function appendRing(path, ring) {
    if (!ring?.length) return;
    const first = ring[0];
    path.moveTo(projectLon(first[0]), projectLat(first[1]));
    for (let index = 1; index < ring.length; index += 1) {
      path.lineTo(projectLon(ring[index][0]), projectLat(ring[index][1]));
    }
    path.closePath();
  }

  function createPath(geometry) {
    const path = new Path2D();
    if (geometry.type === "Polygon") {
      for (const ring of geometry.coordinates) appendRing(path, ring);
    } else if (geometry.type === "MultiPolygon") {
      for (const polygon of geometry.coordinates) {
        for (const ring of polygon) appendRing(path, ring);
      }
    }
    return path;
  }

  function createCityHitPolygons(geometry) {
    const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    return polygons.map((polygon) =>
      polygon.map((ring) => ring.map(([lon, lat]) => [projectLon(lon), projectLat(lat)])),
    );
  }

  function pointInRing(point, ring) {
    let inside = false;
    for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
      const [x, y] = ring[index];
      const [previousX, previousY] = ring[previous];
      if (
        y > point[1] !== previousY > point[1] &&
        point[0] < ((previousX - x) * (point[1] - y)) / (previousY - y) + x
      ) {
        inside = !inside;
      }
    }
    return inside;
  }

  function pointInCity(point, city) {
    return city.polygons.some((polygon) =>
      pointInRing(point, polygon[0]) &&
      !polygon.slice(1).some((hole) => pointInRing(point, hole)),
    );
  }

  function buildMap() {
    const positions = [];
    forEachPosition(data.nation.features[0].geometry, (position) => positions.push(position));
    bounds = {
      west: Math.min(...positions.map((position) => position[0])),
      east: Math.max(...positions.map((position) => position[0])),
      south: Math.min(...positions.map((position) => position[1])),
      north: Math.max(...positions.map((position) => position[1]))
    };

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const margin = Math.min(width, height) * 0.08;
    const lonSpan = bounds.east - bounds.west;
    const latSpan = bounds.north - bounds.south;
    baseScale = Math.min((width - margin * 2) / lonSpan, (height - margin * 2) / latSpan);
    baseWidth = lonSpan * baseScale;
    baseHeight = latSpan * baseScale;
    nationPath = createPath(data.nation.features[0].geometry);
    cities = data.cities.features
      .map((feature) => {
        const meta = CITY_META[String(feature.properties.id)];
        if (!meta) return null;
        const cityPositions = [];
        forEachPosition(feature.geometry, (position) => cityPositions.push(position));
        const center = {
          x: projectLon((
            Math.min(...cityPositions.map((position) => position[0])) +
            Math.max(...cityPositions.map((position) => position[0]))
          ) / 2),
          y: projectLat((
            Math.min(...cityPositions.map((position) => position[1])) +
            Math.max(...cityPositions.map((position) => position[1]))
          ) / 2)
        };
        return {
          ...meta,
          id: String(feature.properties.id),
          center,
          path: createPath(feature.geometry),
          polygons: createCityHitPolygons(feature.geometry)
        };
      })
      .filter(Boolean);

    // Lanzhou is the fixed visual focus requested for the national overview.
    focusCenter = { x: projectLon(103.8343), y: projectLat(36.0611) };
  }

  function fitMap() {
    view.scale = view.minScale;
    view.offsetX = focusCenter
      ? canvas.clientWidth / 2 - focusCenter.x * view.scale
      : (canvas.clientWidth - baseWidth) / 2;
    view.offsetY = focusCenter
      ? canvas.clientHeight / 2 - focusCenter.y * view.scale
      : (canvas.clientHeight - baseHeight) / 2;
  }

  function requestRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => {
      renderQueued = false;
      draw();
    });
  }

  function draw() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(canvas.clientWidth * dpr) || canvas.height !== Math.round(canvas.clientHeight * dpr)) {
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    ctx.save();
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.scale, view.scale);

    ctx.fillStyle = "#D5D9D7";
    ctx.fill(nationPath, "evenodd");
    ctx.strokeStyle = "rgba(49, 63, 64, 0.72)";
    ctx.lineWidth = 1.25 / view.scale;
    ctx.stroke(nationPath);

    const emphasizedCity = hoveredCity || selectedCity;
    for (const city of cities) {
      ctx.fillStyle = city.color;
      ctx.globalAlpha = 0.95;
      ctx.fill(city.path);
      ctx.globalAlpha = 1;
      if (city === emphasizedCity) {
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2.2 / view.scale;
        ctx.stroke(city.path);
      }
    }

    ctx.restore();
  }

  function localPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      screenX: event.clientX - rect.left,
      screenY: event.clientY - rect.top,
      x: (event.clientX - rect.left - view.offsetX) / view.scale,
      y: (event.clientY - rect.top - view.offsetY) / view.scale
    };
  }

  function presentCity(city) {
    if (city) {
      tint.style.backgroundColor = city.color;
      tint.classList.add("active");
      selectionTitle.textContent = city.name;
      selectionTitle.style.color = city.color;
      selectionTitle.classList.add("active");
      selectionDescription.textContent = CITY_DESCRIPTION[city.id] || "敬请期待";
      selectionDescription.classList.add("active");
    } else {
      tint.classList.remove("active");
      selectionTitle.textContent = "请选择城市";
      selectionTitle.style.color = "";
      selectionTitle.classList.remove("active");
      selectionDescription.textContent = "";
      selectionDescription.classList.remove("active");
    }
  }

  function updateHoveredCity(city, screenX, screenY) {
    const changed = hoveredCity !== city;
    hoveredCity = city;
    if (changed) {
      const presented = city || selectedCity;
      presentCity(presented);
      canvas.classList.toggle("city-hover", Boolean(city));
      if (city) {
        tip.textContent = city.name;
        tip.classList.remove("hidden");
      } else {
        tip.classList.add("hidden");
      }
      requestRender();
    }
    if (city) {
      const padding = 16;
      tip.style.left = `${clamp(screenX + 16, padding, canvas.clientWidth - 120)}px`;
      tip.style.top = `${clamp(screenY - 46, padding, canvas.clientHeight - 48)}px`;
    }
  }

  function syncCitySelectionUI() {
    [...cityList.querySelectorAll("[data-city-id]")].forEach((button) => {
      button.classList.toggle("selected", button.dataset.cityId === selectedCity?.id);
    });
    cityEnterPanel.classList.toggle("hidden", !selectedCity);
    if (selectedCity) {
      cityEnterLabel.textContent = `已选择：${selectedCity.name}`;
      const count = window.CITY_STATION_COUNTS?.[selectedCity.id];
      cityStationCount.textContent = selectedCity.playable
        ? `支持 ${Number(count || 0).toLocaleString("zh-CN")} 个站点`
        : "敬请期待";
    }
  }

  function renderCityList() {
    const preferredOrder = ["440100", "440400", "350500", "420100", "442000", "360100", "320500", "441900", "440300", "810000", "440600"];
    cityList.innerHTML = "";
    for (const id of preferredOrder) {
      const city = cities.find((item) => item.id === id);
      if (!city) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "city-list-button";
      button.dataset.cityId = city.id;
      button.style.setProperty("--city-color", city.color);
      button.innerHTML = `
        <i class="city-list-dot"></i>
        <span class="city-list-name">${city.name}</span>
        <span class="city-list-status">${city.playable ? "可经营" : "敬请期待"}</span>
      `;
      button.addEventListener("click", () => selectCity(city));
      cityList.appendChild(button);
    }
    syncCitySelectionUI();
  }

  function playCityAudio(city) {
    if (!cityAudio) return;
    if (homeMusic) {
      homeMusic.volume = HOME_MUSIC_VOLUME * 0.55;
      playHomeMusic();
    }
    cityAudio.pause();
    cityAudio.currentTime = 0;
    if (!city?.audio) {
      cityAudio.removeAttribute("src");
      cityAudio.load();
      playHomeMusic();
      return;
    }
    cityAudio.src = city.audio;
    cityAudio.volume = city.volume ?? 0.34;
    const playback = cityAudio.play();
    if (playback?.catch) {
      playback.catch(() => {
        cityAudio.pause();
        playHomeMusic();
      });
    }
  }

  function updateHomeMusicUI() {
    if (homeMusicToggle) homeMusicToggle.checked = homeMusicEnabled;
    if (homeSettingsBtn) homeSettingsBtn.setAttribute("aria-expanded", String(!homeSettingsPanel?.classList.contains("hidden")));
  }

  function playHomeMusic() {
    if (!homeMusic || !homeMusicEnabled) return;
    homeMusic.volume = cityAudio && !cityAudio.paused
      ? HOME_MUSIC_VOLUME * 0.55
      : HOME_MUSIC_VOLUME;
    const playback = homeMusic.play();
    if (playback?.catch) playback.catch(() => {});
  }

  function setHomeMusicEnabled(enabled, persist = true) {
    homeMusicEnabled = Boolean(enabled);
    if (persist) {
      localStorage.setItem(SHARED_MUSIC_SETTING_KEY, homeMusicEnabled ? "1" : "0");
    }
    updateHomeMusicUI();
    if (homeMusicEnabled) playHomeMusic();
    else if (homeMusic) homeMusic.pause();
  }

  function toggleHomeSettings(force) {
    const shouldOpen = force ?? homeSettingsPanel.classList.contains("hidden");
    homeSettingsPanel.classList.toggle("hidden", !shouldOpen);
    updateHomeMusicUI();
  }

  function cancelCityAnimation() {
    cityAnimationToken += 1;
    if (cityAnimationFrame) cancelAnimationFrame(cityAnimationFrame);
    cityAnimationFrame = 0;
  }

  function animateToCity(city) {
    cancelCityAnimation();
    if (!city?.center) return;
    const token = cityAnimationToken;
    const startScale = view.scale;
    const startX = view.offsetX;
    const startY = view.offsetY;
    const targetScale = view.maxScale;
    const targetX = canvas.clientWidth / 2 - city.center.x * targetScale;
    const targetY = canvas.clientHeight / 2 - city.center.y * targetScale;
    const startTime = performance.now();
    const duration = 1000;

    const step = (timestamp) => {
      if (token !== cityAnimationToken) return;
      const progress = clamp((timestamp - startTime) / duration, 0, 1);
      view.scale = startScale + (targetScale - startScale) * progress;
      view.offsetX = startX + (targetX - startX) * progress;
      view.offsetY = startY + (targetY - startY) * progress;
      requestRender();
      if (progress < 1) {
        cityAnimationFrame = requestAnimationFrame(step);
      } else {
        cityAnimationFrame = 0;
      }
    };
    cityAnimationFrame = requestAnimationFrame(step);
  }

  function selectCity(city) {
    if (!city) return;
    selectedCity = city;
    hoveredCity = null;
    tip.classList.add("hidden");
    canvas.classList.remove("city-hover");
    presentCity(city);
    syncCitySelectionUI();
    playCityAudio(city);
    animateToCity(city);
    requestRender();
  }

  function pickCity(screenX, screenY) {
    const point = [
      (screenX - view.offsetX) / view.scale,
      (screenY - view.offsetY) / view.scale,
    ];
    return cities.find((city) => pointInCity(point, city)) || null;
  }

  function clampView() {
    const scaledWidth = baseWidth * view.scale;
    const scaledHeight = baseHeight * view.scale;
    if (view.scale <= view.minScale + 0.000001 && focusCenter) {
      view.offsetX = canvas.clientWidth / 2 - focusCenter.x * view.scale;
      view.offsetY = canvas.clientHeight / 2 - focusCenter.y * view.scale;
      return;
    }
    // Panning is constrained by China's national outline, not the six city polygons.
    // A small overscroll margin lets the outer national border move comfortably into view.
    const edgePadding = Math.min(canvas.clientWidth, canvas.clientHeight) * 0.2;
    view.offsetX = clamp(
      view.offsetX,
      -scaledWidth - edgePadding,
      canvas.clientWidth + edgePadding
    );
    view.offsetY = scaledHeight <= canvas.clientHeight
      ? (canvas.clientHeight - scaledHeight) / 2
      : clamp(view.offsetY, -scaledHeight - edgePadding, canvas.clientHeight + edgePadding);
  }

  function openComingSoon(cityName) {
    modalText.textContent = `${cityName}城市与地铁经营内容正在制作中，后续版本开放。`;
    modal.classList.remove("hidden");
  }

  function closeComingSoon() {
    modal.classList.add("hidden");
  }

  canvas.addEventListener("pointerdown", (event) => {
    cancelCityAnimation();
    pointer.down = true;
    pointer.moved = false;
    pointer.startX = event.clientX;
    pointer.startY = event.clientY;
    pointer.lastX = event.clientX;
    pointer.lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add("dragging");
  });

  canvas.addEventListener("pointermove", (event) => {
    const point = localPoint(event);
    if (pointer.down) {
      const dx = event.clientX - pointer.lastX;
      const dy = event.clientY - pointer.lastY;
      if (!pointer.moved && Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) > 4) {
        pointer.moved = true;
      }
      if (pointer.moved) {
        // Keep the distance needed to cross the country consistent as the map zooms.
        const panBoost = Math.max(1, view.scale);
        view.offsetX += dx * panBoost;
        view.offsetY += dy * panBoost;
        clampView();
        updateHoveredCity(null, 0, 0);
        requestRender();
      }
      pointer.lastX = event.clientX;
      pointer.lastY = event.clientY;
      return;
    }
    updateHoveredCity(pickCity(point.screenX, point.screenY), point.screenX, point.screenY);
  });

  canvas.addEventListener("pointerup", (event) => {
    const point = localPoint(event);
    const wasMoved = pointer.moved;
    pointer.down = false;
    pointer.moved = false;
    canvas.classList.remove("dragging");
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    if (!wasMoved) {
      const city = pickCity(point.screenX, point.screenY);
      if (city) selectCity(city);
    }
  });

  canvas.addEventListener("pointercancel", () => {
    pointer.down = false;
    pointer.moved = false;
    canvas.classList.remove("dragging");
  });

  canvas.addEventListener("pointerleave", () => {
    if (!pointer.down) updateHoveredCity(null, 0, 0);
  });

  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    cancelCityAnimation();
    const rect = canvas.getBoundingClientRect();
    const screenX = event.clientX - rect.left;
    const screenY = event.clientY - rect.top;
    const worldX = (screenX - view.offsetX) / view.scale;
    const worldY = (screenY - view.offsetY) / view.scale;
    const factor = event.deltaY < 0 ? 1.14 : 1 / 1.14;
    view.scale = clamp(view.scale * factor, view.minScale, view.maxScale);
    view.offsetX = screenX - worldX * view.scale;
    view.offsetY = screenY - worldY * view.scale;
    clampView();
    requestRender();
  }, { passive: false });

  document.getElementById("closeComingSoonBtn").addEventListener("click", closeComingSoon);
  homeSettingsBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleHomeSettings();
  });
  homeMusicToggle.addEventListener("change", () => setHomeMusicEnabled(homeMusicToggle.checked));
  cityAudio.addEventListener("ended", () => {
    if (homeMusic) homeMusic.volume = HOME_MUSIC_VOLUME;
    playHomeMusic();
  });
  document.addEventListener("pointerdown", (event) => {
    if (
      !homeSettingsPanel.classList.contains("hidden") &&
      !homeSettingsPanel.contains(event.target) &&
      !homeSettingsBtn.contains(event.target)
    ) {
      toggleHomeSettings(false);
    }
    if (!homeMusicGestureArmed) {
      homeMusicGestureArmed = true;
      playHomeMusic();
    }
  }, { capture: true });
  window.addEventListener("storage", (event) => {
    if (event.key === SHARED_MUSIC_SETTING_KEY) {
      setHomeMusicEnabled(event.newValue !== "0", false);
    }
  });
  enterCityBtn.addEventListener("click", () => {
    if (!selectedCity) return;
    if (selectedCity.page) window.location.href = selectedCity.page;
    else openComingSoon(selectedCity.name);
  });
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeComingSoon();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeComingSoon();
  });

  window.addEventListener("resize", () => {
    const oldWidth = baseWidth;
    const centerX = (canvas.clientWidth / 2 - view.offsetX) / view.scale;
    const centerY = (canvas.clientHeight / 2 - view.offsetY) / view.scale;
    buildMap();
    renderCityList();
    fitMap();
    if (oldWidth > 0) {
      view.offsetX = canvas.clientWidth / 2 - centerX * view.scale;
      view.offsetY = canvas.clientHeight / 2 - centerY * view.scale;
      clampView();
    }
    requestRender();
  });

  buildMap();
  renderCityList();
  fitMap();
  const previewCityId = new URLSearchParams(window.location.search).get("previewCity");
  if (previewCityId) {
    const previewCity = cities.find((city) => city.id === String(previewCityId));
    if (previewCity) requestAnimationFrame(() => selectCity(previewCity));
  }
  updateHomeMusicUI();
  playHomeMusic();
  requestRender();
})();
