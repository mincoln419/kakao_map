/**
 * KakaoMap 경로 검색기
 * - KakaoMap SDK: 지도 표시, 마커, 폴리라인, 장소 검색
 * - KakaoMobility Directions API: 경로 탐색 (RECOMMEND / TIME / DISTANCE)
 *
 * 사용 전 설정:
 *   1. index.html의 SDK URL에서 YOUR_KAKAO_JS_KEY → 카카오 JS 앱키로 교체
 *   2. 아래 CONFIG.REST_API_KEY → 카카오 REST API 키로 교체
 *   3. 카카오 디벨로퍼스에서 해당 도메인을 Web 플랫폼에 등록 (CORS 허용)
 */
const CONFIG = {
  REST_API_KEY: '4bcf2272d4905515c9a9a92aab611c1c',
  DIRECTIONS_URL: 'https://apis-navi.kakaomobility.com/v1/directions',
  KEYWORD_SEARCH_URL: 'https://dapi.kakao.com/v2/local/search/keyword.json',
  WAYPOINTS_URL: 'https://apis-navi.kakaomobility.com/v1/waypoints/directions',
  TRANSIT_URL: 'https://apis.openapi.sk.com/transit/routes',
  TRANSIT_APP_KEY: 'q768GS2fNQ9gaGZpepBmK90ZaQkDRMwf7hvXy4d2',
  TRANSIT_BEARER: 'eyJhbGciOiJIUzUxMiJ9.eyJtZW1iZXJfaWQiOiJhZG1pbi1tZW1iZXItMDAxIiwidXNlcl9pZCI6ImFkbWluIiwic2NvcGUiOiJyZWFkIHdyaXRlIiwiY2xpZW50X2lkIjoiZGF0YS1wbGF0Zm9ybS1jbGllbnQiLCJhdXRob3JpdGllcyI6WyJST0xFX0FETUlOIiwiTUNQX0FETUlOIiwiU1lTVEVNX0FETUlOIiwiRkxPV19BRE1JTiIsIkFQSV9BRE1JTiIsIk1FTlVfNiIsIk1FTlVfNyIsIk1FTlVfNCIsIk1FTlVfNSIsIk1FTlVfMiIsIk1FTlVfMyIsIk1FTlVfMSIsIk1FTlVfMTEwMCIsIk1FTlVfOCIsIk1FTlVfMTAiLCJNRU5VXzkiLCJNRU5VXzIwMDAiLCJNRU5VXzEwMTAiLCJNRU5VXzExMTAiLCJNRU5VXzEwMzAiLCJNRU5VXzExMzAiLCJNRU5VXzIxIiwiTUVOVV8yMCIsIk1FTlVfMTIiLCJNRU5VXzExIiwiTUVOVV8xMDQwIiwiTUVOVV8xNCIsIk1FTlVfMTMiLCJNRU5VXzE2IiwiTUVOVV8xMTIwIiwiTUVOVV85MjAwIiwiTUVOVV85MTAwIiwiTUVOVV8xNSIsIk1FTlVfMTAwMCIsIk1FTlVfMTgiLCJNRU5VXzE3IiwiTUVOVV8yMDEwIiwiTUVOVV8xMDIwIiwiTUVOVV8xOSIsIk1FTlVfOTAwMCJdLCJzdWIiOiJhZG1pbi1tZW1iZXItMDAxIiwiaWF0IjoxNzc2NzMyNDY2LCJleHAiOjE3NzY3MzYwNjZ9.njW2EMNGy-1UKonkMaNv4-Qdy2_ADBBzAwPTAOAI30AV5fVpX5ieSNBIwAhKWDEPXTUl7p8c6rA5Yix45FIV2A',
};

// ── 상태 ──────────────────────────────────────────────
const state = {
  origin: null,      // { name, x, y }
  destination: null, // { name, x, y }
  polylines: [],     // 현재 지도에 그려진 폴리라인 목록
  markers: { origin: null, destination: null },
  routeData: {},     // { RECOMMEND, TIME, DISTANCE } 원본 응답
  transitData: [],   // 대중교통 itineraries
  waypoints: [],     // 경유지 [{ name, x, y } | null, ...]
  waypointMarkers: [],
};

let currentTab = 'car';

// ── 지도 초기화 ───────────────────────────────────────
const mapContainer = document.getElementById('map');
const kakaoMap = new kakao.maps.Map(mapContainer, {
  center: new kakao.maps.LatLng(37.5665, 126.9780), // 서울 시청 기본 중심
  level: 7,
});

// ── 마커 아이콘 ───────────────────────────────────────
function buildMarkerIcon(fill) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="35" viewBox="0 0 24 35">
      <path fill="${fill}" stroke="#1f2937" stroke-width="1.2" d="M12 1.5c-5.2 0-9.5 4.12-9.5 9.21 0 7.4 8.03 14.87 9.1 23.18.11.83 1.29.83 1.4 0 1.07-8.31 9.1-15.78 9.1-23.18C21.5 5.62 17.2 1.5 12 1.5z"/>
      <circle cx="12" cy="10.8" r="4.2" fill="#fff"/>
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

const MARKER_COLORS = {
  origin: buildMarkerIcon('#2563eb'),
  destination: buildMarkerIcon('#dc2626'),
};

function createMarker(latlng, type) {
  const imageSize = new kakao.maps.Size(24, 35);
  const markerImage = new kakao.maps.MarkerImage(MARKER_COLORS[type], imageSize);
  return new kakao.maps.Marker({ position: latlng, image: markerImage, map: kakaoMap });
}

// ── 장소 검색 ─────────────────────────────────────────

async function searchPlace(keyword, type) {
  if (!keyword.trim()) return;

  const params = new URLSearchParams({ query: keyword, size: 15 });
  try {
    const response = await fetch(`${CONFIG.KEYWORD_SEARCH_URL}?${params}`, {
      headers: { Authorization: `KakaoAK ${CONFIG.REST_API_KEY}` },
    });
    if (!response.ok) throw new Error(`${response.status}`);
    const json = await response.json();
    renderResults(json.documents, type);
  } catch (err) {
    alert('장소 검색 중 오류가 발생했습니다: ' + err.message);
  }
}

function renderResults(data, type) {
  const container = document.getElementById(`${type}-results`);
  container.innerHTML = '';

  if (data.length === 0) {
    container.innerHTML = '<div class="result-item"><span class="place-name">검색 결과 없음</span></div>';
    container.classList.add('visible');
    return;
  }

  data.forEach(place => {
    const item = document.createElement('div');
    item.className = 'result-item';
    item.innerHTML = `
      <div class="place-name">${place.place_name}</div>
      <div class="place-addr">${place.road_address_name || place.address_name}</div>
    `;
    item.addEventListener('click', () => selectPlace(place, type));
    container.appendChild(item);
  });

  container.classList.add('visible');
}

function selectPlace(place, type) {
  const latlng = new kakao.maps.LatLng(place.y, place.x);

  if (type.startsWith('waypoint-')) {
    const idx = parseInt(type.replace('waypoint-', ''));
    if (state.waypointMarkers[idx]) state.waypointMarkers[idx].setMap(null);
    state.waypointMarkers[idx] = new kakao.maps.Marker({ position: latlng, map: kakaoMap });
    state.waypoints[idx] = { name: place.place_name, x: place.x, y: place.y };
  } else {
    if (state.markers[type]) state.markers[type].setMap(null);
    state.markers[type] = createMarker(latlng, type);
    state[type] = { name: place.place_name, x: place.x, y: place.y };
  }

  kakaoMap.setCenter(latlng);

  document.getElementById(`${type}-selected`).textContent = `✔ ${place.place_name}`;
  document.getElementById(`${type}-input`).value = place.place_name;
  document.getElementById(`${type}-results`).classList.remove('visible');
  document.getElementById(`${type}-results`).innerHTML = '';

  updateRouteButton();
  if (state.origin && state.destination) fitMapBounds();
}

function fitMapBounds() {
  const bounds = new kakao.maps.LatLngBounds();
  bounds.extend(new kakao.maps.LatLng(state.origin.y, state.origin.x));
  bounds.extend(new kakao.maps.LatLng(state.destination.y, state.destination.x));
  kakaoMap.setBounds(bounds);
}

function updateRouteButton() {
  const btn = document.getElementById('btn-route');
  btn.disabled = !(state.origin && state.destination);
}

// ── 경유지 관리 ───────────────────────────────────────

function addWaypoint() {
  if (state.waypoints.length >= 3) return;
  state.waypoints.push(null);
  createWaypointEl(state.waypoints.length - 1, null);
  updateAddWaypointBtn();
}

function createWaypointEl(idx, wp) {
  const container = document.getElementById('waypoints-container');
  const div = document.createElement('div');
  div.className = 'waypoint-item';
  div.id = `waypoint-group-${idx}`;
  div.innerHTML = `
    <div class="waypoint-header">
      <label class="waypoint-label">경유지 ${idx + 1}</label>
      <button class="btn-remove-wp" title="삭제">✕</button>
    </div>
    <div class="input-row">
      <input type="text" id="waypoint-${idx}-input" placeholder="경유지 검색..." value="${wp ? wp.name : ''}" />
      <button class="btn-search" id="btn-search-waypoint-${idx}">🔍</button>
    </div>
    <div class="search-results" id="waypoint-${idx}-results"></div>
    <div class="selected-info" id="waypoint-${idx}-selected">${wp ? '✔ ' + wp.name : ''}</div>
  `;
  container.appendChild(div);

  div.querySelector('.btn-remove-wp').addEventListener('click', () => removeWaypoint(idx));
  document.getElementById(`btn-search-waypoint-${idx}`).addEventListener('click', () => {
    searchPlace(document.getElementById(`waypoint-${idx}-input`).value, `waypoint-${idx}`);
  });
  document.getElementById(`waypoint-${idx}-input`).addEventListener('keydown', e => {
    if (e.key === 'Enter') searchPlace(e.target.value, `waypoint-${idx}`);
  });
}

function removeWaypoint(idx) {
  if (state.waypointMarkers[idx]) state.waypointMarkers[idx].setMap(null);
  state.waypoints.splice(idx, 1);
  state.waypointMarkers.splice(idx, 1);
  rebuildWaypointsUI();
}

function rebuildWaypointsUI() {
  document.getElementById('waypoints-container').innerHTML = '';
  state.waypoints.forEach((wp, idx) => createWaypointEl(idx, wp));
  updateAddWaypointBtn();
}

function updateAddWaypointBtn() {
  document.getElementById('btn-add-waypoint').style.display =
    state.waypoints.length >= 3 ? 'none' : '';
}

// ── 경로 검색 ─────────────────────────────────────────

async function fetchRouteWithWaypoints(priority) {
  const response = await fetch(CONFIG.WAYPOINTS_URL, {
    method: 'POST',
    headers: {
      'Authorization': `KakaoAK ${CONFIG.REST_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      origin: { x: state.origin.x, y: state.origin.y },
      destination: { x: state.destination.x, y: state.destination.y },
      waypoints: state.waypoints.filter(Boolean).map(wp => ({
        name: wp.name,
        x: parseFloat(wp.x),
        y: parseFloat(wp.y),
      })),
      priority,
      car_fuel: 'GASOLINE',
      car_hipass: false,
      alternatives: false,
      road_details: false,
      summary: false,
    }),
  });
  if (!response.ok) throw new Error(`API 오류: ${response.status}`);
  return response.json();
}

async function fetchRoute(priority) {
  const params = new URLSearchParams({
    origin:      `${state.origin.x},${state.origin.y}`,
    destination: `${state.destination.x},${state.destination.y}`,
    priority,
    summary:     'false',
  });

  const response = await fetch(`${CONFIG.DIRECTIONS_URL}?${params.toString()}`, {
    method: 'GET',
    headers: {
      'Authorization': `KakaoAK ${CONFIG.REST_API_KEY}`,
      'Content-Type':  'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`API 오류: ${response.status}`);
  }
  return response.json();
}

async function searchRoutes() {
  const btn = document.getElementById('btn-route');
  btn.disabled = true;
  btn.textContent = '검색 중...';

  clearPolylines();
  showResultCards(false);
  document.querySelectorAll('.route-card, .transit-card').forEach(c => c.classList.remove('active'));
  document.getElementById('result-placeholder').textContent = '경로를 불러오는 중...';
  document.getElementById('result-placeholder').style.display = 'block';
  document.getElementById('transit-placeholder').textContent = '경로를 불러오는 중...';
  document.getElementById('transit-placeholder').style.display = 'block';
  document.getElementById('transit-cards').innerHTML = '';
  state.transitData = [];

  const priorities = ['RECOMMEND', 'TIME', 'DISTANCE'];

  const hasWaypoints = state.waypoints.some(Boolean);
  const carFetcher = hasWaypoints ? fetchRouteWithWaypoints : fetchRoute;

  const [carResults, transitResult] = await Promise.allSettled([
    Promise.allSettled(priorities.map(p => carFetcher(p))),
    fetchTransit(),
  ]);

  // 자동차 경로
  try {
    priorities.forEach((priority, i) => {
      const result = carResults.value[i];
      if (result.status === 'fulfilled') {
        state.routeData[priority] = result.value;
        renderRouteCard(priority, result.value);
      } else {
        renderRouteCardError(priority, result.reason.message);
      }
    });
    document.getElementById('result-placeholder').style.display = 'none';
    showResultCards(true);
    if (currentTab === 'car' && state.routeData['RECOMMEND']) {
      drawPolyline(state.routeData['RECOMMEND'], '#3a7bd5');
      document.getElementById('card-recommend').classList.add('active');
    }
  } catch (err) {
    document.getElementById('result-placeholder').textContent = '자동차 경로 검색 실패: ' + err.message;
  }

  // 대중교통 경로
  if (transitResult.status === 'fulfilled') {
    renderTransitResults(transitResult.value);
  } else {
    document.getElementById('transit-placeholder').textContent =
      '대중교통 경로 검색 실패: ' + transitResult.reason.message;
  }

  btn.disabled = false;
  btn.textContent = '경로 검색';
}

// ── 경로 카드 렌더링 ──────────────────────────────────

const CARD_CONFIG = {
  RECOMMEND: { cardId: 'card-recommend', distId: 'recommend-dist', timeId: 'recommend-time', color: '#4caf50' },
  TIME:      { cardId: 'card-time',      distId: 'time-dist',      timeId: 'time-time',      color: '#ff9800' },
  DISTANCE:  { cardId: 'card-distance',  distId: 'distance-dist',  timeId: 'distance-time',  color: '#9c27b0' },
};

function renderRouteCard(priority, data) {
  const cfg = CARD_CONFIG[priority];
  const route = data.routes && data.routes[0];

  if (!route || route.result_code !== 0) {
    renderRouteCardError(priority, route ? route.result_msg : '경로 없음');
    return;
  }

  const distKm = (route.summary.distance / 1000).toFixed(1) + ' km';
  const durMin = Math.ceil(route.summary.duration / 60) + ' 분';

  document.getElementById(cfg.distId).textContent = distKm;
  document.getElementById(cfg.timeId).textContent = durMin;

  // 클릭 시 해당 경로 폴리라인 표시
  const card = document.getElementById(cfg.cardId);
  card.onclick = () => {
    clearPolylines();
    document.querySelectorAll('.route-card').forEach(c => c.classList.remove('active'));
    drawPolyline(data, cfg.color);
    card.classList.add('active');
  };
}

function renderRouteCardError(priority, msg) {
  const cfg = CARD_CONFIG[priority];
  document.getElementById(cfg.distId).textContent = '오류';
  document.getElementById(cfg.timeId).textContent = msg;
}

function showResultCards(show) {
  Object.values(CARD_CONFIG).forEach(cfg => {
    document.getElementById(cfg.cardId).style.display = show ? 'block' : 'none';
  });
}

// ── 탭 전환 ───────────────────────────────────────────

function switchTab(tab) {
  currentTab = tab;
  document.getElementById('tab-car').classList.toggle('active', tab === 'car');
  document.getElementById('tab-transit').classList.toggle('active', tab === 'transit');
  document.getElementById('pane-car').style.display = tab === 'car' ? '' : 'none';
  document.getElementById('pane-transit').style.display = tab === 'transit' ? '' : 'none';

  kakaoMap.relayout();
  clearPolylines();

  if (tab === 'car') {
    const active = document.querySelector('#pane-car .route-card.active');
    if (active?.onclick) active.onclick();
    else if (state.routeData['RECOMMEND']) {
      drawPolyline(state.routeData['RECOMMEND'], '#3a7bd5');
      document.getElementById('card-recommend').classList.add('active');
    }
  } else {
    const active = document.querySelector('#pane-transit .transit-card.active');
    if (active) {
      const idx = parseInt(active.id.replace('transit-card-', ''));
      if (state.transitData[idx]) drawTransitPolylines(state.transitData[idx]);
    }
  }
}

// ── 대중교통 경로 ─────────────────────────────────────

const LEG_MODE = {
  WALK:   { icon: '🚶', bg: '#9e9e9e' },
  SUBWAY: { icon: '🚇', bg: '#0052a1' },
  BUS:    { icon: '🚌', bg: '#f06a26' },
  TRAM:   { icon: '🚊', bg: '#00bcd4' },
};

async function fetchTransit() {
  const response = await fetch(CONFIG.TRANSIT_URL, {
    method: 'POST',
    headers: {
      'appKey': CONFIG.TRANSIT_APP_KEY,
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${CONFIG.TRANSIT_BEARER}`,
    },
    body: JSON.stringify({
      startX: state.origin.x,
      startY: state.origin.y,
      endX: state.destination.x,
      endY: state.destination.y,
      count: 3,
      lang: 0,
      format: 'json',
    }),
  });
  if (!response.ok) throw new Error(`대중교통 API 오류: ${response.status}`);
  return response.json();
}

function renderTransitResults(data) {
  const cards = document.getElementById('transit-cards');
  const placeholder = document.getElementById('transit-placeholder');
  cards.innerHTML = '';

  const itineraries = data?.metaData?.plan?.itineraries;
  if (!itineraries || itineraries.length === 0) {
    placeholder.textContent = '대중교통 경로를 찾을 수 없습니다.';
    placeholder.style.display = 'block';
    return;
  }

  placeholder.style.display = 'none';
  state.transitData = itineraries;

  itineraries.forEach((itin, idx) => {
    const card = document.createElement('div');
    card.className = 'transit-card';
    card.id = `transit-card-${idx}`;

    const totalMin = Math.ceil(itin.totalTime / 60);
    const fare = itin.fare?.regular?.totalFare;
    const fareText = fare != null ? fare.toLocaleString() + ' 원' : '요금 정보 없음';
    const transferText = itin.transferCount > 0 ? `환승 ${itin.transferCount}회` : '직통';

    card.innerHTML = `
      <div class="transit-summary">
        <span class="transit-total-time">${totalMin}분</span>
        <span class="transit-fare">${fareText}</span>
        <span class="transit-transfer">${transferText}</span>
      </div>
      <div class="transit-legs">${buildLegsHtml(itin.legs)}</div>
    `;

    card.addEventListener('click', () => {
      document.querySelectorAll('.transit-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      drawTransitPolylines(itin);
    });

    cards.appendChild(card);
  });

  if (currentTab === 'transit' && itineraries.length > 0) {
    document.getElementById('transit-card-0').classList.add('active');
    drawTransitPolylines(itineraries[0]);
  }
}

function buildLegsHtml(legs) {
  return legs.map((leg, i) => {
    const cfg = LEG_MODE[leg.mode] || { icon: '🚌', bg: '#607d8b' };
    const min = Math.ceil((leg.sectionTime || 0) / 60);
    const name = leg.mode !== 'WALK' && leg.route ? leg.route : '';
    const label = `${cfg.icon}${name ? ' ' + name : ''} ${min}분`;
    const bg = leg.routeColor ? `#${leg.routeColor}` : cfg.bg;
    const arrow = i < legs.length - 1 ? '<span class="transit-arrow">›</span>' : '';
    return `<span class="transit-leg" style="background:${bg}">${label}</span>${arrow}`;
  }).join('');
}

function drawTransitPolylines(itin) {
  clearPolylines();

  const bounds = new kakao.maps.LatLngBounds();
  let extendCount = 0;

  itin.legs.forEach(leg => {
    const cfg = LEG_MODE[leg.mode] || { bg: '#607d8b' };
    const color = leg.routeColor ? `#${leg.routeColor}` : cfg.bg;
    const isWalk = leg.mode === 'WALK';

    let path = [];
    if (leg.passShape?.linestring) {
      path = parseLinestring(leg.passShape.linestring);
    } else if (leg.start && leg.end) {
      path = [
        new kakao.maps.LatLng(parseFloat(leg.start.lat), parseFloat(leg.start.lon)),
        new kakao.maps.LatLng(parseFloat(leg.end.lat), parseFloat(leg.end.lon)),
      ];
    }

    path.forEach(p => { bounds.extend(p); extendCount++; });
    if (path.length < 2) return;

    const polyline = new kakao.maps.Polyline({
      path,
      strokeWeight: isWalk ? 3 : 5,
      strokeColor: color,
      strokeOpacity: isWalk ? 0.5 : 0.85,
      strokeStyle: isWalk ? 'shortdash' : 'solid',
      map: kakaoMap,
    });
    state.polylines.push(polyline);
  });

  if (extendCount > 0) kakaoMap.setBounds(bounds);
}

function parseLinestring(linestring) {
  const path = [];
  const tokens = linestring.trim().split(/\s+/);

  if (tokens.length > 0 && tokens[0].includes(',')) {
    // 형식: "lon,lat lon,lat ..."
    tokens.forEach(token => {
      const [lonStr, latStr] = token.split(',');
      const lon = parseFloat(lonStr);
      const lat = parseFloat(latStr);
      if (!isNaN(lon) && !isNaN(lat)) path.push(new kakao.maps.LatLng(lat, lon));
    });
  } else {
    // 형식: "lon lat lon lat ..."
    for (let i = 0; i + 1 < tokens.length; i += 2) {
      const lon = parseFloat(tokens[i]);
      const lat = parseFloat(tokens[i + 1]);
      if (!isNaN(lon) && !isNaN(lat)) path.push(new kakao.maps.LatLng(lat, lon));
    }
  }
  return path;
}

// ── 폴리라인 ──────────────────────────────────────────

function drawPolyline(data, color) {
  clearPolylines();

  const route = data.routes && data.routes[0];
  if (!route) return;

  route.sections.forEach(section => {
    section.roads.forEach(road => {
      const vertexes = road.vertexes;
      const path = [];
      for (let i = 0; i < vertexes.length; i += 2) {
        path.push(new kakao.maps.LatLng(vertexes[i + 1], vertexes[i]));
      }

      const polyline = new kakao.maps.Polyline({
        path,
        strokeWeight: 5,
        strokeColor: color,
        strokeOpacity: 0.8,
        strokeStyle: 'solid',
        map: kakaoMap,
      });

      state.polylines.push(polyline);
    });
  });

  // 경로 전체가 보이도록 지도 조정
  if (route.summary.bound) {
    const b = route.summary.bound;
    const bounds = new kakao.maps.LatLngBounds(
      new kakao.maps.LatLng(b.min_y, b.min_x),
      new kakao.maps.LatLng(b.max_y, b.max_x)
    );
    kakaoMap.setBounds(bounds);
  }
}

function clearPolylines() {
  state.polylines.forEach(pl => pl.setMap(null));
  state.polylines = [];
}

// ── 이벤트 바인딩 ─────────────────────────────────────

document.getElementById('btn-search-origin').addEventListener('click', () => {
  const keyword = document.getElementById('origin-input').value;
  searchPlace(keyword, 'origin');
});

document.getElementById('btn-search-dest').addEventListener('click', () => {
  const keyword = document.getElementById('destination-input').value;
  searchPlace(keyword, 'destination');
});

// Enter 키로도 검색 가능
document.getElementById('origin-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') searchPlace(e.target.value, 'origin');
});

document.getElementById('destination-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') searchPlace(e.target.value, 'destination');
});

document.getElementById('btn-route').addEventListener('click', searchRoutes);

// 검색 결과 바깥 클릭 시 닫기
document.addEventListener('click', e => {
  const leftPanel = document.getElementById('panel-left');
  if (!leftPanel.contains(e.target)) {
    document.querySelectorAll('#panel-left .search-results.visible').forEach(el => {
      el.classList.remove('visible');
    });
  }
});
