var map = new kakao.maps.Map(document.getElementById('map'), {
  center: new kakao.maps.LatLng(37.5665, 126.9780),
  level: 8
});

var REST_KEY = 'KakaoAK 4bcf2272d4905515c9a9a92aab611c1c';

var originData = null, destData = null;
var markers = {}, infoWindows = {};
var polylines = {};
var selectedType = null;

function buildMarkerIcon(fill) {
  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="35" viewBox="0 0 24 35">' +
      '<path fill="' + fill + '" stroke="#1f2937" stroke-width="1.2" d="M12 1.5c-5.2 0-9.5 4.12-9.5 9.21 0 7.4 8.03 14.87 9.1 23.18.11.83 1.29.83 1.4 0 1.07-8.31 9.1-15.78 9.1-23.18C21.5 5.62 17.2 1.5 12 1.5z"/>' +
      '<circle cx="12" cy="10.8" r="4.2" fill="#fff"/>' +
    '</svg>';
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

var ROUTE_TYPES = [
  {
    key: 'RECOMMEND',
    label: '추천 경로',
    icon: '★',
    badge: '추천',
    color: '#4a90e2',
    activeBg: '#f0f6ff',
    activeBorder: '#4a90e2',
    badgeBg: '#4a90e2',
    weight: 6,
    opacity: 0.9
  },
  {
    key: 'TIME',
    label: '최단 시간',
    icon: '⏱',
    badge: '빠름',
    color: '#e67e22',
    activeBg: '#fff8f0',
    activeBorder: '#e67e22',
    badgeBg: '#e67e22',
    weight: 6,
    opacity: 0.9
  },
  {
    key: 'DISTANCE',
    label: '최단 거리',
    icon: '↔',
    badge: '짧음',
    color: '#27ae60',
    activeBg: '#f0fff5',
    activeBorder: '#27ae60',
    badgeBg: '#27ae60',
    weight: 6,
    opacity: 0.9
  }
];

/* ?? ?뷀꽣 ???? */
document.getElementById('origin-input').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') searchKeyword('origin');
});
document.getElementById('dest-input').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') searchKeyword('dest');
});

/* ?? ?μ냼 寃??(REST API) ?? */
function searchKeyword(type) {
  var keyword = document.getElementById(type === 'origin' ? 'origin-input' : 'dest-input').value.trim();
  if (!keyword) { showError((type === 'origin' ? '출발지' : '목적지') + '를 입력해 주세요.'); return; }

  showLoading(true);
  fetch('https://dapi.kakao.com/v2/local/search/keyword.json?query=' + encodeURIComponent(keyword), {
    headers: { 'Authorization': REST_KEY }
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    showLoading(false);
    if (!data.documents || data.documents.length === 0) {
      showError('검색 결과가 없습니다: ' + keyword);
      return;
    }
    showResults(type, data.documents.slice(0, 5));
  })
  .catch(function() {
    showLoading(false);
    showError('검색 중 오류가 발생했습니다.');
  });
}

/* ?? 寃곌낵 ?쒕∼?ㅼ슫 ?? */
function showResults(type, items) {
  var el = document.getElementById(type + '-results');
  el.innerHTML = '';
  items.forEach(function(place) {
    var div = document.createElement('div');
    div.className = 'result-item';
    div.innerHTML =
      '<div class="r-name">' + place.place_name + '</div>' +
      '<div class="r-addr">' + (place.road_address_name || place.address_name) + '</div>';
    div.onclick = function() {
      selectPlace(type, place);
      el.style.display = 'none';
    };
    el.appendChild(div);
  });
  el.style.display = 'block';
}

/* ?? ?μ냼 ?좏깮 ?? */
function selectPlace(type, place) {
  var latlng = new kakao.maps.LatLng(place.y, place.x);
  var data = {
    name: place.place_name,
    addr: place.road_address_name || place.address_name,
    latlng: latlng,
    x: place.x,
    y: place.y
  };
  if (type === 'origin') {
    originData = data;
    document.getElementById('origin-input').value = place.place_name;
  } else {
    destData = data;
    document.getElementById('dest-input').value = place.place_name;
  }
  placeMarker(type, latlng, place.place_name);
  map.setCenter(latlng);
  map.setLevel(5);
}

/* ?? 留덉빱 諛곗튂 ?? */
function placeMarker(type, latlng, label) {
  if (markers[type]) markers[type].setMap(null);
  if (infoWindows[type]) infoWindows[type].close();

  var imgUrl = type === 'origin'
    ? buildMarkerIcon('#2563eb')
    : buildMarkerIcon('#dc2626');

  markers[type] = new kakao.maps.Marker({
    position: latlng,
    map: map,
    image: new kakao.maps.MarkerImage(imgUrl, new kakao.maps.Size(24, 35))
  });

  infoWindows[type] = new kakao.maps.InfoWindow({
    content: '<div style="padding:5px 10px;font-size:12px;font-weight:700;white-space:nowrap;">' +
             (type === 'origin' ? '출발' : '도착') + ' · ' + label + '</div>'
  });
  infoWindows[type].open(map, markers[type]);
}

/* ?? 寃쎈줈 李얘린 硫붿씤 ?? */
function findRoute() {
  if (!originData) { showError('출발지를 먼저 검색해 주세요.'); return; }
  if (!destData)   { showError('목적지를 먼저 검색해 주세요.'); return; }

  clearPolylines();
  document.getElementById('result-panel').style.display = 'none';
  document.getElementById('route-cards').innerHTML = '';

  var btn = document.getElementById('route-btn');
  btn.disabled = true;
  showLoading(true);

  var requests = ROUTE_TYPES.map(function(rt) {
    return fetchRoute(rt.key);
  });

  Promise.all(requests)
    .then(function(results) {
      showLoading(false);
      btn.disabled = false;

      var hasAny = false;
      results.forEach(function(data, i) {
        var rt = ROUTE_TYPES[i];
        if (data && data.routes && data.routes[0] && data.routes[0].result_code === 0) {
          drawPolyline(rt, data.routes[0]);
          renderCard(rt, data.routes[0].summary);
          hasAny = true;
        } else {
          renderCardError(rt);
        }
      });

      if (!hasAny) {
        showError('경로를 찾을 수 없습니다. 출발지와 목적지를 확인해 주세요.');
        return;
      }

      document.getElementById('origin-name').textContent = originData.name;
      document.getElementById('origin-addr').textContent = originData.addr;
      document.getElementById('dest-name').textContent   = destData.name;
      document.getElementById('dest-addr').textContent   = destData.addr;

      document.getElementById('kakao-link').href =
        'https://map.kakao.com/link/from/' +
        encodeURIComponent(originData.name) + ',' + originData.y + ',' + originData.x +
        '/to/' +
        encodeURIComponent(destData.name) + ',' + destData.y + ',' + destData.x;

      document.getElementById('result-panel').style.display = 'flex';
      selectRoute('RECOMMEND');
    })
    .catch(function() {
      showLoading(false);
      btn.disabled = false;
      showError('경로 요청 중 오류가 발생했습니다.');
    });
}

/* ?? Directions API ?몄텧 ?? */
function fetchRoute(priority) {
  var url = 'https://apis-navi.kakaomobility.com/v1/directions?' +
    'origin=' + originData.x + ',' + originData.y +
    '&destination=' + destData.x + ',' + destData.y +
    '&priority=' + priority;
  return fetch(url, { headers: { 'Authorization': REST_KEY } })
    .then(function(res) { return res.json(); })
    .catch(function() { return null; });
}

/* ?? ?대━?쇱씤 洹몃━湲??? */
function drawPolyline(rt, route) {
  var path = [];
  route.sections.forEach(function(section) {
    section.roads.forEach(function(road) {
      var v = road.vertexes;
      for (var i = 0; i < v.length; i += 2) {
        path.push(new kakao.maps.LatLng(v[i + 1], v[i]));
      }
    });
  });

  polylines[rt.key] = new kakao.maps.Polyline({
    path: path,
    strokeWeight: rt.weight,
    strokeColor: rt.color,
    strokeOpacity: 0.35,
    strokeStyle: 'solid'
  });
  polylines[rt.key].setMap(map);
}

/* ?? 寃쎈줈 移대뱶 ?뚮뜑留??? */
function renderCard(rt, summary) {
  var min  = Math.ceil(summary.duration / 60);
  var km   = (summary.distance / 1000).toFixed(1);
  var toll = summary.fare && summary.fare.toll > 0
    ? '통행료 ' + summary.fare.toll.toLocaleString() + '원'
    : '통행료 없음';

  var card = document.createElement('div');
  card.className = 'route-card';
  card.id = 'card-' + rt.key;
  card.onclick = function() { selectRoute(rt.key); };
  card.innerHTML =
    '<div class="rc-header">' +
      '<span class="rc-icon">' + rt.icon + '</span>' +
      '<span class="rc-title" style="color:' + rt.color + '">' + rt.label + '</span>' +
      '<span class="rc-badge" style="background:' + rt.badgeBg + '">' + rt.badge + '</span>' +
    '</div>' +
    '<div class="rc-stats">' +
      '<div class="rc-time" style="color:' + rt.color + '">' + min + '<span>분</span></div>' +
      '<div class="rc-dist">' + km + ' km</div>' +
    '</div>' +
    '<div class="rc-toll">' + toll + '</div>';

  document.getElementById('route-cards').appendChild(card);
}

function renderCardError(rt) {
  var card = document.createElement('div');
  card.className = 'route-card';
  card.id = 'card-' + rt.key;
  card.innerHTML =
    '<div class="rc-header">' +
      '<span class="rc-icon">' + rt.icon + '</span>' +
      '<span class="rc-title" style="color:#aaa">' + rt.label + '</span>' +
    '</div>' +
    '<div style="font-size:12px;color:#aaa;margin-top:4px;">경로를 찾을 수 없습니다</div>';
  document.getElementById('route-cards').appendChild(card);
}

/* ?? 寃쎈줈 ?좏깮 ?? */
function selectRoute(key) {
  selectedType = key;
  var rt = ROUTE_TYPES.find(function(r) { return r.key === key; });

  ROUTE_TYPES.forEach(function(r) {
    if (polylines[r.key]) {
      var isSelected = r.key === key;
      polylines[r.key].setOptions({
        strokeWeight: isSelected ? 7 : 4,
        strokeOpacity: isSelected ? 0.95 : 0.2
      });
      if (isSelected) {
        polylines[r.key].setMap(null);
        polylines[r.key].setMap(map);
      }
    }

    var card = document.getElementById('card-' + r.key);
    if (!card) return;
    if (r.key === key) {
      card.style.background = rt.activeBg;
      card.style.borderColor = rt.activeBorder;
      card.classList.add('active');
    } else {
      card.style.background = '';
      card.style.borderColor = '#e8e8e8';
      card.classList.remove('active');
    }
  });

  if (polylines[key]) {
    var path = polylines[key].getPath();
    var bounds = new kakao.maps.LatLngBounds();
    path.forEach(function(p) { bounds.extend(p); });
    map.setBounds(bounds, 60);
  }
}

/* ?? ???꾩튂 ?ъ슜 ?? */
function useMyLocation() {
  if (!navigator.geolocation) { showError('위치 서비스를 지원하지 않는 브라우저입니다.'); return; }
  showLoading(true);
  navigator.geolocation.getCurrentPosition(function(pos) {
    var lng = pos.coords.longitude, lat = pos.coords.latitude;
    var latlng = new kakao.maps.LatLng(lat, lng);
    fetch('https://dapi.kakao.com/v2/local/geo/coord2address.json?x=' + lng + '&y=' + lat, {
      headers: { 'Authorization': REST_KEY }
    })
    .then(function(res) { return res.json(); })
    .then(function(data) {
      showLoading(false);
      var addr = '현재 위치';
      if (data.documents && data.documents.length > 0) {
        var d = data.documents[0];
        addr = d.road_address ? d.road_address.address_name : d.address.address_name;
      }
      originData = { name: '현재 위치', addr: addr, latlng: latlng, x: String(lng), y: String(lat) };
      document.getElementById('origin-input').value = '현재 위치';
      placeMarker('origin', latlng, '현재 위치');
      map.setCenter(latlng);
      map.setLevel(5);
    })
    .catch(function() {
      showLoading(false);
      originData = { name: '현재 위치', addr: '', latlng: latlng, x: String(lng), y: String(lat) };
      document.getElementById('origin-input').value = '현재 위치';
      placeMarker('origin', latlng, '현재 위치');
      map.setCenter(latlng);
      map.setLevel(5);
    });
  }, function() {
    showLoading(false);
    showError('위치 정보를 가져올 수 없습니다.');
  });
}

/* ?? ?대━?쇱씤 ?꾩껜 ?쒓굅 ?? */
function clearPolylines() {
  Object.keys(polylines).forEach(function(k) {
    if (polylines[k]) polylines[k].setMap(null);
  });
  polylines = {};
}

/* ?? ?좏떥 ?? */
function showError(msg) {
  var el = document.getElementById('error-msg');
  el.textContent = msg;
  el.style.display = 'block';
  setTimeout(function() { el.style.display = 'none'; }, 4000);
}

function showLoading(show) {
  document.getElementById('loading').style.display = show ? 'block' : 'none';
}

/* ?쒕∼?ㅼ슫 ?몃? ?대┃ ?リ린 */
document.addEventListener('click', function(e) {
  ['origin-results', 'dest-results'].forEach(function(id) {
    var el = document.getElementById(id);
    if (!el.contains(e.target) &&
        e.target.id !== (id === 'origin-results' ? 'origin-input' : 'dest-input')) {
      el.style.display = 'none';
    }
  });
});
