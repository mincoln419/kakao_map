## 사용 API

주소검색 api
curl --location 'https://dapi.kakao.com/v2/local/search/keyword.json?query=%ED%95%9C%EC%A0%84KPS&page=1&size=10' \
--header 'Authorization: KakaoAK 4bcf2272d4905515c9a9a92aab611c1c'


거리검색 api
curl --location 'https://apis-navi.kakaomobility.com/v1/directions?origin=127.140140971956%2C37.5340601657583&destination=127.101261924348%2C37.4868656608786&priority=TIME' \
--header 'Authorization: KakaoAK 4bcf2272d4905515c9a9a92aab611c1c'


대중교통 api 
curl --location 'https://apis.openapi.sk.com/transit/routes' \
--header 'appKey: q768GS2fNQ9gaGZpepBmK90ZaQkDRMwf7hvXy4d2' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer eyJhbGciOiJIUzUxMiJ9.eyJtZW1iZXJfaWQiOiJhZG1pbi1tZW1iZXItMDAxIiwidXNlcl9pZCI6ImFkbWluIiwic2NvcGUiOiJyZWFkIHdyaXRlIiwiY2xpZW50X2lkIjoiZGF0YS1wbGF0Zm9ybS1jbGllbnQiLCJhdXRob3JpdGllcyI6WyJST0xFX0FETUlOIiwiTUNQX0FETUlOIiwiU1lTVEVNX0FETUlOIiwiRkxPV19BRE1JTiIsIkFQSV9BRE1JTiIsIk1FTlVfNiIsIk1FTlVfNyIsIk1FTlVfNCIsIk1FTlVfNSIsIk1FTlVfMiIsIk1FTlVfMyIsIk1FTlVfMSIsIk1FTlVfMTEwMCIsIk1FTlVfOCIsIk1FTlVfMTAiLCJNRU5VXzkiLCJNRU5VXzIwMDAiLCJNRU5VXzEwMTAiLCJNRU5VXzExMTAiLCJNRU5VXzEwMzAiLCJNRU5VXzExMzAiLCJNRU5VXzIxIiwiTUVOVV8yMCIsIk1FTlVfMTIiLCJNRU5VXzExIiwiTUVOVV8xMDQwIiwiTUVOVV8xNCIsIk1FTlVfMTMiLCJNRU5VXzE2IiwiTUVOVV8xMTIwIiwiTUVOVV85MjAwIiwiTUVOVV85MTAwIiwiTUVOVV8xNSIsIk1FTlVfMTAwMCIsIk1FTlVfMTgiLCJNRU5VXzE3IiwiTUVOVV8yMDEwIiwiTUVOVV8xMDIwIiwiTUVOVV8xOSIsIk1FTlVfOTAwMCJdLCJzdWIiOiJhZG1pbi1tZW1iZXItMDAxIiwiaWF0IjoxNzc2NzMyNDY2LCJleHAiOjE3NzY3MzYwNjZ9.njW2EMNGy-1UKonkMaNv4-Qdy2_ADBBzAwPTAOAI30AV5fVpX5ieSNBIwAhKWDEPXTUl7p8c6rA5Yix45FIV2A' \
--data '
{
	"startX": "127.02550910860451",
	"startY": "37.63788539420793",
	"endX": "127.443444861145",
	"endY": "36.6007457438577",
	"count" : 1,
	"lang": 0,
	"format":"json"
}

경유지 api

curl --location 'https://apis-navi.kakaomobility.com/v1/waypoints/directions' \
--header 'Authorization: KakaoAK 4bcf2272d4905515c9a9a92aab611c1c' \
--header 'Content-Type: application/json' \
--data '{
  "origin": {
      "x": "127.11024293202674",
      "y": " 37.394348634049784",
      "angle": 270
  },
  "destination": {
      "x": "127.10860518470294",
      "y": "37.401999820065534"
  },
  "waypoints": [
      {
          "name": "name0",
          "x": 127.11341936045922,
          "y": 37.39639094915999
      }
  ],
  "priority": "RECOMMEND",
  "car_fuel": "GASOLINE",
  "car_hipass": false,
  "alternatives": false,
  "road_details": false,
  "summary": false
}'
