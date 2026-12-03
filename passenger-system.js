(() => {
  "use strict";

  window.PassengerSystem = {
    create(deps) {
      const {
        stationById,
        lineById,
        stationLines,
        connectedStationIds,
        isLineInService,
        isStationSuspended,
        getDemandMultiplier,
        getPassengerModelMode,
        getStationExitMultiplier,
        segmentMinutes,
        stationIsAhead,
        lineLoopAnchorId,
        virtualGroupMemberIds,
        lineColors: LINE_COLORS
      } = deps;
      const {
        MAX_WAITING,
        PASSENGER_BATCH_SIZE,
        MAX_TRAIN_LOAD_FACTOR,
        TERMINAL_MISTAKE_REVERSE_PROBABILITY,
        DEMAND_GENERATION_SCALE,
        DAILY_MULTIPLIER_SUM,
        REVENUE_SCALE
      } = deps.constants;
      const state = new Proxy({}, {
        get(_target, property) { return deps.getState()[property]; },
        set(_target, property, value) {
          deps.getState()[property] = value;
          return true;
        }
      });

      const routeCache = new Map();
      let routeCacheSignature = "";
      const ROUTE_CACHE_LIMIT = 20_000;
      let odContextCache = null;

      function clamp(value, minimum, maximum) {
        return Math.max(minimum, Math.min(maximum, value));
      }

      function samplePoisson(lambda) {
        const mean = Math.max(0, Number(lambda) || 0);
        if (mean <= 0) return 0;
        if (mean > 40) {
          const normal = mean + Math.sqrt(mean) * (Math.random() + Math.random() + Math.random() - 1.5) * 2;
          return Math.max(0, Math.round(normal));
        }
        const limit = Math.exp(-mean);
        let product = 1;
        let count = 0;
        do {
          count += 1;
          product *= Math.random();
        } while (product > limit);
        return count - 1;
      }

      function stationDistanceKm(first, second) {
        const lon1 = Number(first?.lon);
        const lat1 = Number(first?.lat);
        const lon2 = Number(second?.lon);
        const lat2 = Number(second?.lat);
        if (![lon1, lat1, lon2, lat2].every(Number.isFinite)) return 0;
        const rad = Math.PI / 180;
        const deltaLon = (lon2 - lon1) * rad;
        const deltaLat = (lat2 - lat1) * rad;
        const a =
          Math.sin(deltaLat / 2) ** 2 +
          Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(deltaLon / 2) ** 2;
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
      }

      function demandPeriod(minutes) {
        const hour = ((Number(minutes) % 1440) + 1440) % 1440 / 60;
        if (hour >= 7.5 && hour < 9.5) return "morning";
        if (hour >= 16.5 && hour < 19) return "evening";
        return "other";
      }

      function stationRoleScores(station) {
        const density = Math.max(0, Number(station.populationDensity) || 0);
        const demand = Math.max(0.5, Number(station.demand) || 1);
        const category = String(station.category || "");
        const sourceType = String(station.sourceType || "");
        const name = String(station.name || "");
        const densityNorm = clamp(Math.log1p(density) / Math.log1p(50_000), 0, 1);
        const demandNorm = clamp((demand - 0.5) / 3, 0, 1);
        const center = /中心|商业|商圈|澳门半岛|氹仔|路凼/.test(category);
        const residential = /县城|新城|外围|镇街|社区/.test(category);
        const university = /高校/.test(sourceType) || /大学|学院|校区/.test(name);
        const hub = /铁路|机场|城际|枢纽/.test(sourceType + name);
        return {
          residential: 0.45 + densityNorm * 0.55 + (residential ? 0.24 : 0),
          activity:
            0.55 +
            demandNorm * 0.42 +
            (center ? 0.32 : 0) +
            (university ? 0.22 : 0) +
            (hub ? 0.18 : 0),
        };
      }

      function buildOdContext(stations, minutes) {
        const active = stations.filter(Boolean);
        const period = demandPeriod(minutes);
        const signature = active
          .map((station) =>
            [
              station.id,
              Number(station.dailyDemand) || 0,
              Number(station.demand) || 0,
              Number(station.populationDensity) || 0,
              station.category || "",
              station.sourceType || "",
              station.lon,
              station.lat,
            ].join(":")
          )
          .sort()
          .join("|") + `#${period}`;
        if (odContextCache?.signature === signature) return odContextCache;

        const rows = active.map((station) => ({
          station,
          role: stationRoleScores(station),
        }));
        const originRaw = new Map();
        const attraction = new Map();
        for (const { station, role } of rows) {
          const originFactor = period === "morning"
            ? role.residential
            : period === "evening"
              ? role.activity
              : 1;
          const attractionFactor = period === "morning"
            ? role.activity
            : period === "evening"
              ? role.residential
              : 1;
          originRaw.set(station.id, Math.max(1, Number(station.dailyDemand) || 1) * originFactor);
          attraction.set(station.id, Math.max(0.05, Number(station.demand) || 1) * attractionFactor);
        }
        const averageOrigin = rows.length
          ? [...originRaw.values()].reduce((sum, value) => sum + value, 0) / rows.length
          : 1;
        const origin = new Map(
          [...originRaw.entries()].map(([id, value]) => [id, value / Math.max(1, averageOrigin)]),
        );

        const balances = new Map(active.map((station) => [station.id, 1]));
        const originTotal = rows.reduce((sum, { station }) => sum + origin.get(station.id), 0);
        const attractionTotal = [...attraction.values()].reduce((sum, value) => sum + value, 0);
        const target = new Map(
          [...attraction.entries()].map(([id, value]) => [
            id,
            attractionTotal > 0 ? value / attractionTotal * originTotal : 0,
          ]),
        );
        for (let iteration = 0; iteration < 4; iteration += 1) {
          const accumulated = new Map(active.map((station) => [station.id, 0]));
          for (const originStation of active) {
            const weighted = active
              .filter((destinationStation) => destinationStation.id !== originStation.id)
              .map((destinationStation) => {
                const distance = stationDistanceKm(originStation, destinationStation);
                const decay = 0.035 + Math.exp(-distance / 9.5);
                return {
                  station: destinationStation,
                  weight:
                    (attraction.get(destinationStation.id) || 0.05) *
                    (balances.get(destinationStation.id) || 1) *
                    decay,
                };
              });
            const total = weighted.reduce((sum, item) => sum + item.weight, 0);
            if (total <= 0) continue;
            const people = origin.get(originStation.id) || 0;
            for (const item of weighted) {
              accumulated.set(
                item.station.id,
                (accumulated.get(item.station.id) || 0) + people * item.weight / total,
              );
            }
          }
          for (const station of active) {
            const observed = accumulated.get(station.id) || 0;
            const desired = target.get(station.id) || 0;
            if (observed > 0.000001) {
              balances.set(
                station.id,
                clamp((balances.get(station.id) || 1) * desired / observed, 0.05, 20),
              );
            }
          }
        }
        odContextCache = { signature, period, origin, attraction, balances };
        return odContextCache;
      }

      function timeOfDayMultiplier(minutes) {
        const hour = (minutes / 60) % 24;
        if (hour >= 7 && hour < 9.5) return 4.1;
        if (hour >= 17 && hour < 19.5) return 4.5;
        if (hour >= 12 && hour < 14) return 1.55;
        if (hour >= 9.5 && hour < 17) return 1.25;
        if (hour >= 19.5 && hour < 22.5) return 1.55;
        if (hour >= 22.5 || hour < 6) return 0.18;
        return 0.65;
      }

      function stationWaitingPeople(station) {
        return station.waiting.reduce(
          (sum, passenger) => sum + Math.max(0, Number(passenger.count) || 1),
          0,
        );
      }

      function stationTimeDemandMultiplier(station, minutes) {
        const profile = station?.timeDemandProfile;
        if (!profile) return 1;
        const hour = (minutes / 60) % 24;
        return hour >= Number(profile.startHour) && hour < Number(profile.endHour)
          ? Number(profile.peakMultiplier) || 1
          : Number(profile.offPeakMultiplier) || 1;
      }

      function trainPassengerCount(train) {
        return train.passengers.reduce(
          (sum, passenger) => sum + Math.max(0, Number(passenger.count) || 1),
          0,
        );
      }

      function trainLoadPercent(train) {
        return train?.capacity ? trainPassengerCount(train) / train.capacity * 100 : 0;
      }

      function trainLoadLevel(train) {
        const load = trainLoadPercent(train);
        if (load >= 90) return 10;
        return clamp(Math.floor(Math.max(0, load) / 10) + 1, 1, 9);
      }

      function lineDirectionDestinations(line, stationId) {
        if (!line) return [];
        if (line.isLoop) {
          const anchor = stationById(lineLoopAnchorId(line));
          return [
            { key: "clockwise", label: `顺时针回${anchor?.name || "锚点站"}` },
            { key: "counterclockwise", label: `逆时针回${anchor?.name || "锚点站"}` }
          ];
        }
        const first = stationById(line.stations[0]);
        const last = stationById(line.stations[line.stations.length - 1]);
        return [
          { key: "forward", label: `往${last?.name || "终点站"}` },
          { key: "reverse", label: `往${first?.name || "起点站"}` }
        ];
      }

      function passengerLineDirectionKey(line, stationId, targetStationId) {
        if (!line) return "other";
        if (line.isLoop && line.stations.length >= 3) {
          const stationIndex = line.stations.indexOf(stationId);
          const targetIndex = line.stations.indexOf(targetStationId);
          if (stationIndex < 0 || targetIndex < 0) return "other";
          return targetIndex === (stationIndex + 1) % line.stations.length
            ? "clockwise"
            : "counterclockwise";
        }
        return line.stations.indexOf(targetStationId) > line.stations.indexOf(stationId)
          ? "forward"
          : "reverse";
      }

      function stationWaitingDestinations(station) {
        return stationLines(station.id).map((line) => {
          const counts = Object.fromEntries(
            lineDirectionDestinations(line, station.id).map((direction) => [direction.key, 0])
          );
          for (const passenger of station.waiting) {
            const segment = passenger.route?.[passenger.routeIndex];
            if (!segment || segment.lineId !== line.id || segment.from !== station.id) continue;
            const key = passengerLineDirectionKey(line, station.id, segment.to);
            if (Object.prototype.hasOwnProperty.call(counts, key)) {
              counts[key] += Math.max(0, Number(passenger.count) || 1);
            }
          }
          return {
            line,
            destinations: lineDirectionDestinations(line, station.id).map((direction) => ({
              ...direction,
              count: counts[direction.key] || 0
            }))
          };
        });
      }

      function recordStationFlow(station, type, count = 1) {
        const people = Math.max(0, Number(count) || 0);
        if (!station || !people) return;
        if (type !== "exit") {
          station.flowToday = (station.flowToday || 0) + people;
          state.ridershipToday += people;
          state.totalRides += people;
        }
        if (type === "entry") station.entryToday = (station.entryToday || 0) + people;
        if (type === "exit") station.exitToday = (station.exitToday || 0) + people;
        if (type === "transfer") station.transfersToday = (station.transfersToday || 0) + people;
      }

      function recordLineEntryRide(lineId, count = 1) {
        const line = lineById(lineId);
        if (line) line.ridesToday = (line.ridesToday || 0) + Math.max(0, Number(count) || 0);
      }

      function chooseRandomDestination(station, activeStations = null) {
        const active = activeStations || state.stations;
        let total = 0;
        let last = null;
        for (const item of active) {
          if (item.id === station.id) continue;
          if (!activeStations && stationLines(item.id).length === 0) continue;
          total += Math.max(0.01, Number(item.demand) || 1);
          last = item;
        }
        if (!last || total <= 0) return null;
        let roll = Math.random() * total;
        for (const item of active) {
          if (item.id === station.id) continue;
          if (!activeStations && stationLines(item.id).length === 0) continue;
          roll -= Math.max(0.01, Number(item.demand) || 1);
          if (roll <= 0) return item;
        }
        return last;
      }

      function buildDestinationPool(stations, originStation = null, odContext = null) {
        const entries = [];
        let total = 0;
        const seenVirtualGroups = new Set();
        for (const station of stations) {
          const members = (virtualGroupMemberIds?.(station.id) || [station.id])
            .map(stationById)
            .filter(Boolean);
          const groupKey = members.length > 1
            ? `group:${members.map((member) => member.id).sort().join("|")}`
            : `station:${station.id}`;
          if (seenVirtualGroups.has(groupKey)) continue;
          seenVirtualGroups.add(groupKey);
          const weight = Math.max(
            0.01,
            ...members.map((member) => {
              const attraction = odContext?.attraction?.get(member.id) ??
                Math.max(0.05, Number(member.demand) || 1);
              const balance = odContext?.balances?.get(member.id) || 1;
              const distance = originStation ? stationDistanceKm(originStation, member) : 0;
              const decay = originStation ? 0.035 + Math.exp(-distance / 9.5) : 1;
              return attraction *
                balance *
                decay *
                stationTimeDemandMultiplier(member, state.clockMinutes) *
                (getDemandMultiplier?.(member.id) ?? 1);
            }),
          );
          entries.push({ station, weight, start: total, end: total + weight });
          total += weight;
        }
        return { entries, total };
      }

      function chooseDestinationFromPool(origin, pool) {
        const originEntry = pool.entries.find((entry) => entry.station.id === origin.id);
        const availableWeight = pool.total - (originEntry?.weight || 0);
        if (availableWeight <= 0) return null;
        const rolled = Math.random() * availableWeight;
        const target = rolled + (originEntry && rolled >= originEntry.start ? originEntry.weight : 0);
        let low = 0;
        let high = pool.entries.length - 1;
        while (low < high) {
          const middle = (low + high) >> 1;
          if (pool.entries[middle].end <= target) low = middle + 1;
          else high = middle;
        }
        return pool.entries[low]?.station || null;
      }

      function distributePeopleAcrossMembers(people, members, destination, adjacency) {
        const weighted = members.map((station) => {
          const route = routeFor(station.id, destination.id, adjacency);
          return {
            station,
            weight: route?.length ? 1 + stationLines(station.id).length : 0,
            remaining: 0,
          };
        });
        const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);
        if (!totalWeight) return [];
        let assigned = 0;
        for (const item of weighted) {
          item.share = people * item.weight / totalWeight;
          item.remaining = Math.floor(item.share);
          assigned += item.remaining;
        }
        let remainder = people - assigned;
        const fractional = [...weighted].sort(
          (left, right) => (right.share % 1) - (left.share % 1),
        );
        for (let index = 0; remainder > 0 && fractional.length; index += 1) {
          fractional[index % fractional.length].remaining += 1;
          remainder -= 1;
        }
        return weighted.filter((item) => item.remaining > 0);
      }

      function buildAdjacency(minutes = state.clockMinutes) {
        const adjacency = new Map();
        const activeLines = [];
        const suspendedStations = [];
        for (const station of state.stations) {
          adjacency.set(station.id, []);
          if (isStationSuspended?.(station.id)) suspendedStations.push(station.id);
        }

        for (const line of state.lines) {
          if (!isLineInService(line, minutes) || line.stations.length < 2) continue;
          activeLines.push(
            `${line.id}:${line.isLoop ? 1 : 0}:${line.interval}:${line.speedKmh}:${line.stations.join(",")}`
          );
          const edgeCount = line.isLoop && line.stations.length >= 3
            ? line.stations.length
            : line.stations.length - 1;
          for (let index = 0; index < edgeCount; index += 1) {
            const a = stationById(line.stations[index]);
            const b = stationById(line.stations[(index + 1) % line.stations.length]);
            if (!a || !b || isStationSuspended?.(a.id) || isStationSuspended?.(b.id)) continue;
            const ride = segmentMinutes(a, b, line);
            adjacency.get(a.id).push({ from: a.id, to: b.id, lineId: line.id, ride });
            adjacency.get(b.id).push({ from: b.id, to: a.id, lineId: line.id, ride });
          }
        }
        adjacency._signature = `${activeLines.join("|")}#${suspendedStations.sort().join(",")}`;
        return adjacency;
      }

      function ensureRouteCache(adjacency) {
        const signature = adjacency?._signature || "";
        if (signature !== routeCacheSignature) {
          routeCache.clear();
          routeCacheSignature = signature;
        }
      }

      class MinHeap {
        constructor() { this.items = []; }
        get size() { return this.items.length; }
        push(value) {
          const items = this.items;
          items.push(value);
          let index = items.length - 1;
          while (index > 0) {
            const parent = (index - 1) >> 1;
            if (items[parent].cost <= value.cost) break;
            items[index] = items[parent];
            index = parent;
          }
          items[index] = value;
        }
        pop() {
          const items = this.items;
          if (!items.length) return null;
          const root = items[0];
          const last = items.pop();
          if (items.length && last) {
            let index = 0;
            while (true) {
              const left = index * 2 + 1;
              if (left >= items.length) break;
              const right = left + 1;
              const child = right < items.length && items[right].cost < items[left].cost
                ? right
                : left;
              if (items[child].cost >= last.cost) break;
              items[index] = items[child];
              index = child;
            }
            items[index] = last;
          }
          return root;
        }
      }

      function findRoute(startId, endId, adjacency = buildAdjacency()) {
        if (startId === endId) return [];
        if (!adjacency.has(startId) || !adjacency.has(endId)) return null;

        const startKey = `${startId}|none`;
        const bestCost = new Map([[startKey, 0]]);
        const previous = new Map();
        const heap = new MinHeap();
        heap.push({ key: startKey, stationId: startId, lineId: "none", cost: 0 });
        let destinationState = null;

        while (heap.size) {
          const current = heap.pop();
          if (current.cost > (bestCost.get(current.key) ?? Infinity) + 0.0001) continue;
          if (current.stationId === endId) {
            destinationState = current;
            break;
          }

          for (const edge of adjacency.get(current.stationId) || []) {
            const edgeLine = lineById(edge.lineId);
            if (!edgeLine) continue;
            let extra = edge.ride;
            if (current.lineId === "none") {
              extra += Math.max(0.6, edgeLine.interval / 2);
            } else if (current.lineId !== edge.lineId) {
              extra += Math.max(1.8, edgeLine.interval / 2 + 1.5);
            }
            const nextCost = current.cost + extra;
            const nextKey = `${edge.to}|${edge.lineId}`;
            if (nextCost >= (bestCost.get(nextKey) ?? Infinity)) continue;
            bestCost.set(nextKey, nextCost);
            previous.set(nextKey, { previousKey: current.key, edge });
            heap.push({
              key: nextKey,
              stationId: edge.to,
              lineId: edge.lineId,
              cost: nextCost
            });
          }
        }

        if (!destinationState) return null;
        const edges = [];
        let key = destinationState.key;
        while (previous.has(key)) {
          const step = previous.get(key);
          edges.push(step.edge);
          key = step.previousKey;
        }
        edges.reverse();

        const segments = [];
        for (const edge of edges) {
          const last = segments[segments.length - 1];
          if (last && last.lineId === edge.lineId && last.to === edge.from) {
            last.to = edge.to;
            last.edgeCount += 1;
          } else {
            segments.push({
              lineId: edge.lineId,
              from: edge.from,
              to: edge.to,
              edgeCount: 1
            });
          }
        }
        return segments;
      }

      function routeFor(originId, destinationId, adjacency) {
        ensureRouteCache(adjacency);
        const key = `${originId}>${destinationId}`;
        if (routeCache.has(key)) return routeCache.get(key);
        const route = findRoute(originId, destinationId, adjacency);
        if (routeCache.size >= ROUTE_CACHE_LIMIT) routeCache.clear();
        routeCache.set(key, route);
        return route;
      }

      function cohortKey(passenger) {
        if (passenger._cohortKey) return passenger._cohortKey;
        const routeKey = (passenger.route || [])
          .map((segment) => `${segment.lineId}:${segment.from}>${segment.to}`)
          .join("|");
        passenger._cohortKey =
          `${passenger.destination}|${passenger.routeIndex || 0}|${routeKey}|` +
          `${passenger.pendingLineCountId || ""}`;
        return passenger._cohortKey;
      }

      function queueCohort(collection, passenger) {
        if (getPassengerModelMode?.() === "performance") {
          collection.push(passenger);
          return passenger;
        }
        const key = cohortKey(passenger);
        const existing = collection.find((item) => cohortKey(item) === key);
        if (existing) {
          existing.count += passenger.count;
          return existing;
        }
        collection.push(passenger);
        return passenger;
      }

      function createPassenger(origin, destination, adjacency, count = PASSENGER_BATCH_SIZE) {
        const route = routeFor(origin.id, destination.id, adjacency);
        if (!route || !route.length) return null;
        const edgeCount = route.reduce((sum, segment) => sum + segment.edgeCount, 0);
        return {
          id: `${origin.id}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
          origin: origin.id,
          destination: destination.id,
          route,
          routeIndex: 0,
          fare: 4 + edgeCount * 1.2,
          count: Math.max(1, Math.round(Number(count) || 1)),
          bornAt: state.clockMinutes,
          color: LINE_COLORS[Math.floor(Math.random() * LINE_COLORS.length)]
        };
      }

      function generatePassengers() {
        const activeIds = connectedStationIds();
        if (!activeIds.size) return;
        const multiplier = timeOfDayMultiplier(state.clockMinutes);
        const adjacency = buildAdjacency();
        ensureRouteCache(adjacency);
        const activeDestinations = state.stations.filter(
          (station) => activeIds.has(station.id) && stationLines(station.id).length > 0
        );
        const odContext = buildOdContext(activeDestinations, state.clockMinutes);

        const processedGroups = new Set();
        for (const station of state.stations) {
          if (!activeIds.has(station.id)) continue;
          const virtualMembers = (virtualGroupMemberIds?.(station.id) || [station.id])
            .map(stationById)
            .filter((member) => member && activeIds.has(member.id));
          const groupKey = virtualMembers.length > 1
            ? virtualMembers.map((member) => member.id).sort().join("|")
            : station.id;
          if (processedGroups.has(groupKey)) continue;
          processedGroups.add(groupKey);
          const groupIds = new Set(virtualMembers.map((member) => member.id));
          const waiting = virtualMembers.reduce(
            (sum, member) => sum + stationWaitingPeople(member),
            0,
          );
          if (waiting >= MAX_WAITING) continue;

          const dailyDemand = Math.max(
            ...virtualMembers.map((member) => Number(member.dailyDemand) || 0),
          );
          const stationMultiplier = stationTimeDemandMultiplier(station, state.clockMinutes);
          const directionalOriginMultiplier = Math.max(
            0.05,
            ...virtualMembers.map((member) => odContext.origin.get(member.id) || 1),
          );
          const expectedPeople =
            dailyDemand * multiplier * stationMultiplier * directionalOriginMultiplier * DEMAND_GENERATION_SCALE /
            DAILY_MULTIPLIER_SUM * (getDemandMultiplier?.(station.id) ?? 1);
          let people = samplePoisson(expectedPeople);
          people = Math.min(people, MAX_WAITING - waiting);
          if (people <= 0) continue;

          const eligibleDestinations = activeDestinations.filter(
            (candidateStation) => !groupIds.has(candidateStation.id),
          );
          const groupDestinationPool = buildDestinationPool(
            eligibleDestinations,
            station,
            odContext,
          );
          const destination = chooseDestinationFromPool(station, groupDestinationPool);
          if (!destination) continue;
          if (getPassengerModelMode?.() === "performance") {
            for (let person = 0; person < people; person += 1) {
              const individualDestination = chooseDestinationFromPool(station, groupDestinationPool);
              if (!individualDestination) break;
              const individualMember = virtualMembers.length > 1
                ? distributePeopleAcrossMembers(
                    1,
                    virtualMembers,
                    individualDestination,
                    adjacency,
                  )[0]
                : { station, remaining: 1 };
              if (!individualMember) continue;
              const passenger = createPassenger(
                individualMember.station,
                individualDestination,
                adjacency,
                1,
              );
              if (!passenger) continue;
              individualMember.station.waiting.push(passenger);
              recordStationFlow(individualMember.station, "entry", 1);
              recordLineEntryRide(passenger.route[0]?.lineId, 1);
            }
          } else if (virtualMembers.length === 1) {
            const passenger = createPassenger(station, destination, adjacency, people);
            if (!passenger) continue;
            queueCohort(station.waiting, passenger);
            recordStationFlow(station, "entry", passenger.count);
            recordLineEntryRide(passenger.route[0]?.lineId, passenger.count);
          } else {
            const allocations = distributePeopleAcrossMembers(
              people,
              virtualMembers,
              destination,
              adjacency,
            );
            for (const allocation of allocations) {
              const passenger = createPassenger(
                allocation.station,
                destination,
                adjacency,
                allocation.remaining,
              );
              if (!passenger) continue;
              queueCohort(allocation.station.waiting, passenger);
              recordStationFlow(allocation.station, "entry", passenger.count);
              recordLineEntryRide(passenger.route[0]?.lineId, passenger.count);
            }
          }
        }
      }

      function rerouteAllWaiting(clearOnboard = true) {
        const adjacency = buildAdjacency();
        ensureRouteCache(adjacency);
        for (const station of state.stations) {
          const remaining = [];
          for (const passenger of station.waiting) {
            const route = routeFor(station.id, passenger.destination, adjacency);
            if (!route || !route.length) continue;
            passenger.route = route;
            passenger.routeIndex = 0;
            passenger._cohortKey = "";
            queueCohort(remaining, passenger);
          }
          station.waiting = remaining;
        }
        if (clearOnboard) {
          for (const line of state.lines) {
            for (const train of line.trains) train.passengers = [];
          }
        }
      }

      function completePassengerAtStation(line, passenger, station, terminal) {
        const people = Math.max(0, Number(passenger.count) || 1);
        const segment = passenger.route[passenger.routeIndex];
        if (segment && segment.to === station.id) {
          passenger.routeIndex += 1;
          if (passenger.routeIndex >= passenger.route.length) {
            const revenue = passenger.fare * people * REVENUE_SCALE;
            recordStationFlow(
              station,
              "exit",
              people * (getStationExitMultiplier?.(station.id) ?? 1),
            );
            state.cash += revenue;
            state.revenueToday += revenue;
            line.revenueToday = (line.revenueToday || 0) + revenue;
          } else {
            recordStationFlow(station, "transfer", people);
            state.totalTransfers += people;
            passenger.pendingLineCountId = passenger.route[passenger.routeIndex]?.lineId || null;
            passenger._cohortKey = "";
            queueCohort(station.waiting, passenger);
          }
          return null;
        }
        if (!terminal) return passenger;
        if (Math.random() < TERMINAL_MISTAKE_REVERSE_PROBABILITY) return passenger;
        const revenue = passenger.fare * people * REVENUE_SCALE;
        recordStationFlow(
          station,
          "exit",
          people * (getStationExitMultiplier?.(station.id) ?? 1),
        );
        state.cash += revenue;
        state.revenueToday += revenue;
        line.revenueToday = (line.revenueToday || 0) + revenue;
        return null;
      }

      function boardTrainAtStation(line, train, station) {
        if (!line || !train || !station || train.retiring) return;
        if (isStationSuspended?.(station.id)) return;
        let room = Math.floor(train.capacity * MAX_TRAIN_LOAD_FACTOR) - trainPassengerCount(train);
        if (room <= 0) return;

        const stillWaiting = [];
        for (const passenger of station.waiting) {
          if (room <= 0) {
            stillWaiting.push(passenger);
            continue;
          }
          const segment = passenger.route[passenger.routeIndex];
          const canBoard =
            segment &&
            segment.from === station.id &&
            segment.lineId === line.id &&
            stationIsAhead(line, train.cycleIndex, segment.to, train);
          if (!canBoard) {
            stillWaiting.push(passenger);
            continue;
          }

          const passengerCount = Math.max(1, Number(passenger.count) || 1);
          const boarding = Math.min(room, passengerCount);
          const onboard = boarding === passengerCount
            ? passenger
            : {
                ...passenger,
                id: `${passenger.id}-part-${Date.now()}`,
                count: boarding,
                pendingLineCountId: null,
                _cohortKey: ""
              };
          onboard.count = boarding;
          onboard._cohortKey = "";
          queueCohort(train.passengers, onboard);

          if (boarding < passengerCount) {
            passenger.count -= boarding;
            stillWaiting.push(passenger);
          }
          if (passenger.pendingLineCountId === line.id) {
            recordLineEntryRide(line.id, boarding);
            if (boarding === passengerCount) passenger.pendingLineCountId = null;
          }
          room -= boarding;
          station.boardsToday += boarding;
        }
        station.waiting = stillWaiting;
      }

      function processTrainArrival(line, train, station, terminalOverride = null) {
        if (isStationSuspended?.(station.id)) return;
        const terminal = terminalOverride ?? (
          !line.isLoop &&
          (station.id === line.stations[0] || station.id === line.stations[line.stations.length - 1])
        );
        const remaining = [];
        for (const passenger of train.passengers) {
          const remainder = completePassengerAtStation(line, passenger, station, terminal);
          if (remainder) remaining.push(remainder);
        }
        train.passengers = remaining;
        if (!terminal) boardTrainAtStation(line, train, station);
      }

      return {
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
      };
    }
  };
})();
