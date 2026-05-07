# Plan: KakaoMap 경로 검색기

**Feature**: kakaomap-route-finder
**Date**: 2026-05-06
**Phase**: Plan

---

## Executive Summary

| 항목 | 내용 |
|------|------|
| Feature | KakaoMap SDK + KakaoMobility API 기반 경로 검색 정적 페이지 |
| 출력 파일 | docs/index.html, docs/app.js |
| 소요 예상 | 1 세션 |
| 핵심 가치 | Vanilla JS + KakaoMap SDK 만으로 동작하는 경량 경로 검색 UI |

### Value Delivered

| 관점 | 내용 |
|------|------|
| Problem | 출발지-목적지 좌표를 모르는 사용자가 키워드로 장소 검색 후 바로 경로를 비교하기 어려움 |
| Solution | 키워드 검색 → 마커 확인 → 경로 3종 비교(추천/최단시간/최단거리)를 한 화면에서 처리 |
| Function UX Effect | 돋보기 버튼 클릭 → 목록 선택 → 지도 마커 → 경로검색 버튼 → 결과 패널에 거리/시간 표기 |
| Core Value | 프레임워크 없이 순수 HTML + JS 2파일로 완성, KakaoMap SDK CDN만으로 동작 |

---

## Context Anchor

| 항목 | 내용 |
|------|------|
| WHY | 지도 기반 경로 검색 UI 프로토타입 필요. 의존성 없이 가볍게 |
| WHO | 카카오 API 키를 보유한 개발자/내부 사용자 |
| RISK | KakaoMobility Directions API의 브라우저 CORS 정책 — REST API Key를 클라이언트에서 직접 호출 시 허용 도메인 등록 필요 |
| SUCCESS | 키워드 검색 → 마커 → 3가지 경로 결과(거리+소요시간) + 폴리라인이 모두 동작 |
| SCOPE | index.html + app.js 2개 파일, 외부 CSS/JS 라이브러리 없음 |

---

## 1. 요구사항

### 필수 기능
- [ ] KakaoMap SDK로 지도 표시 (가운데 패널)
- [ ] 출발지 키워드 검색 (돋보기 버튼 → Places API → 목록 표시 → 선택 시 마커)
- [ ] 목적지 키워드 검색 (동일)
- [ ] 경로검색 버튼 → KakaoMobility Directions API 3회 호출 (RECOMMEND, TIME, DISTANCE)
- [ ] 우측 패널에 3가지 경로 결과 표시 (거리 km, 소요시간 분)
- [ ] 선택된 경로의 폴리라인을 지도에 그리기

### 제약 조건
- Framework/Library 없음 (순수 Vanilla JS)
- HTML과 JS 파일 분리
- CSS는 레이아웃 프레임만 (좌/중/우 3패널)
- 출력 위치: `docs/index.html`, `docs/app.js`

---

## 2. 기술 스택

| 구성 | 상세 |
|------|------|
| KakaoMap SDK | `https://dapi.kakao.com/v2/maps/sdk.js?appkey=JS_KEY&libraries=services` |
| Places 검색 | `kakao.maps.services.Places` (SDK 내장, CORS 없음) |
| Directions API | `GET https://apis-navi.kakaomobility.com/v1/directions` (REST API Key 필요) |
| 마커 | `kakao.maps.Marker` |
| 폴리라인 | `kakao.maps.Polyline` |

---

## 3. 화면 레이아웃

```
┌─────────────────────────────────────────────────────────┐
│ 좌측 패널 (280px)  │     지도 (flex-1)    │ 우측 패널(300px) │
│                    │                      │                  │
│ [출발지 입력] [🔍] │                      │ 추천 경로        │
│  ─ 검색결과 목록   │    KakaoMap          │  거리: X km      │
│                    │                      │  소요: X분       │
│ [목적지 입력] [🔍] │                      │                  │
│  ─ 검색결과 목록   │                      │ 최단 시간        │
│                    │                      │  거리: X km      │
│ [경로검색 버튼]    │                      │  소요: X분       │
│                    │                      │                  │
│                    │                      │ 최단 거리        │
│                    │                      │  거리: X km      │
│                    │                      │  소요: X분       │
└─────────────────────────────────────────────────────────┘
```

---

## 4. API 명세

### KakaoMap Places 검색
```js
const ps = new kakao.maps.services.Places();
ps.keywordSearch(keyword, (data, status) => {
  // data: [{place_name, address_name, x, y}, ...]
});
```

### KakaoMobility Directions
```
GET https://apis-navi.kakaomobility.com/v1/directions
Authorization: KakaoAK {REST_API_KEY}
?origin={x},{y}&destination={x},{y}&priority=RECOMMEND|TIME|DISTANCE&summary=false
```

응답 핵심 필드:
- `routes[0].summary.distance` (미터)
- `routes[0].summary.duration` (초)
- `routes[0].sections[].roads[].vertexes` (폴리라인 좌표 배열)

---

## 5. 구현 순서

1. `docs/` 폴더 생성
2. `docs/index.html` — 3패널 레이아웃 + KakaoMap SDK 로드
3. `docs/app.js` — 지도 초기화, 검색, 경로탐색 로직
