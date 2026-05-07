(function (window) {
  if (!window.L) {
    throw new Error('Leaflet must be loaded before osm-kakao-compat.js');
  }

  var TILE_URL = '/osm-tiles/{z}/{x}/{y}.png';
  var TILE_OPTIONS = {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
  };

  function toLeafletZoom(level) {
    var parsed = Number(level);
    if (!Number.isFinite(parsed)) return 12;
    return Math.max(1, 19 - parsed);
  }

  function toKakaoLevel(zoom) {
    var parsed = Number(zoom);
    if (!Number.isFinite(parsed)) return 7;
    return Math.max(1, 19 - parsed);
  }

  function toLeafletLatLng(value) {
    if (!value) return null;
    if (value instanceof LatLng) return window.L.latLng(value.lat, value.lng);
    if (value.lat !== undefined && value.lng !== undefined) return window.L.latLng(value.lat, value.lng);
    if (Array.isArray(value) && value.length >= 2) return window.L.latLng(value[0], value[1]);
    return null;
  }

  function toLeafletPath(path) {
    return (path || []).map(toLeafletLatLng).filter(Boolean);
  }

  function Size(width, height) {
    this.width = Number(width);
    this.height = Number(height);
  }

  Size.prototype.m = function () { return this.width; };
  Size.prototype.i = function () { return this.height; };

  function LatLng(lat, lng) {
    this.lat = Number(lat);
    this.lng = Number(lng);
  }

  LatLng.prototype.getLat = function () { return this.lat; };
  LatLng.prototype.getLng = function () { return this.lng; };

  function LatLngBounds(sw, ne) {
    this._bounds = window.L.latLngBounds([]);
    if (sw) this.extend(sw);
    if (ne) this.extend(ne);
  }

  LatLngBounds.prototype.extend = function (latlng) {
    var point = toLeafletLatLng(latlng);
    if (point) this._bounds.extend(point);
  };

  function MarkerImage(src, size) {
    this.src = src;
    this.size = size || new Size(24, 35);
  }

  function buildIcon(image) {
    if (!image || !image.src) return undefined;
    var iconSize = image.size ? [image.size.width, image.size.height] : [24, 35];
    return window.L.icon({
      iconUrl: image.src,
      iconSize: iconSize,
      iconAnchor: [Math.round(iconSize[0] / 2), iconSize[1]],
      popupAnchor: [0, -iconSize[1]]
    });
  }

  function Map(container, options) {
    this._map = window.L.map(container, {
      zoomControl: true,
      attributionControl: true
    });
    this._tileLayer = window.L.tileLayer(TILE_URL, TILE_OPTIONS).addTo(this._map);
    var center = toLeafletLatLng(options && options.center) || window.L.latLng(37.5665, 126.9780);
    var zoom = toLeafletZoom(options && options.level);
    this._map.setView(center, zoom);
  }

  Map.prototype.setCenter = function (latlng) {
    var point = toLeafletLatLng(latlng);
    if (point) this._map.panTo(point);
  };

  Map.prototype.setBounds = function (bounds, padding) {
    if (!bounds || !bounds._bounds || !bounds._bounds.isValid()) return;
    var pad = Number(padding) || 24;
    this._map.fitBounds(bounds._bounds, { padding: [pad, pad] });
  };

  Map.prototype.setLevel = function (level) {
    this._map.setZoom(toLeafletZoom(level));
  };

  Map.prototype.getLevel = function () {
    return toKakaoLevel(this._map.getZoom());
  };

  Map.prototype.relayout = function () {
    this._map.invalidateSize();
  };

  function Marker(options) {
    this._position = options.position;
    this._icon = buildIcon(options.image);
    this._marker = window.L.marker(toLeafletLatLng(options.position), this._icon ? { icon: this._icon } : undefined);
    this._map = null;
    if (options.map) this.setMap(options.map);
  }

  Marker.prototype.setMap = function (map) {
    if (this._map && this._marker) this._marker.remove();
    this._map = map || null;
    if (this._map) this._marker.addTo(this._map._map);
  };

  Marker.prototype.getPosition = function () {
    return this._position;
  };

  function Polyline(options) {
    this._path = options.path || [];
    this._options = {
      color: options.strokeColor || '#3388ff',
      weight: options.strokeWeight || 3,
      opacity: options.strokeOpacity == null ? 1 : options.strokeOpacity
    };
    if (options.strokeStyle === 'shortdash') this._options.dashArray = '6 6';
    this._polyline = window.L.polyline(toLeafletPath(this._path), this._options);
    this._map = null;
    if (options.map) this.setMap(options.map);
  }

  Polyline.prototype.setMap = function (map) {
    if (this._map) this._polyline.remove();
    this._map = map || null;
    if (this._map) this._polyline.addTo(this._map._map);
  };

  Polyline.prototype.setOptions = function (options) {
    if (options.strokeColor) this._options.color = options.strokeColor;
    if (options.strokeWeight != null) this._options.weight = options.strokeWeight;
    if (options.strokeOpacity != null) this._options.opacity = options.strokeOpacity;
    if (options.strokeStyle) this._options.dashArray = options.strokeStyle === 'shortdash' ? '6 6' : null;
    this._polyline.setStyle(this._options);
  };

  Polyline.prototype.getPath = function () {
    return this._path;
  };

  function InfoWindow(options) {
    this._content = options.content || '';
    this._popup = window.L.popup({ autoClose: false, closeButton: false, className: 'osm-info-window' })
      .setContent(this._content);
    this._map = null;
  }

  InfoWindow.prototype.open = function (map, marker) {
    this.close();
    this._map = map;
    var point = marker && marker._marker ? marker._marker.getLatLng() : null;
    if (!point) return;
    this._popup.setLatLng(point);
    this._popup.openOn(map._map);
  };

  InfoWindow.prototype.close = function () {
    if (!this._map) return;
    this._map._map.closePopup(this._popup);
    this._map = null;
  };

  window.kakao = window.kakao || {};
  window.kakao.maps = {
    Map: Map,
    Size: Size,
    LatLng: LatLng,
    LatLngBounds: LatLngBounds,
    MarkerImage: MarkerImage,
    Marker: Marker,
    Polyline: Polyline,
    InfoWindow: InfoWindow
  };
})(window);
