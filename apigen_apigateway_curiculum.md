
# APIgen / API Gateway 사용자 교육 커리큘럼 2시간

## 1. 교육 목적

| 구분          | 목적                                                                       |
| ----------- | ------------------------------------------------------------------------ |
| API Gateway | 대내외 API 등록, 관리, 배포, 인증, 유량 모니터링 방법 이해                                    |
| APIgen      | Block과 Provider 기반으로 DB/API 연계 API를 생성하고, JSON/XML 응답 타입 및 전문변환 설정 방법 이해 |

---

# 2. 전체 교육 구성

| 시간            | 교육 주제                | 주요 내용                                          |
| ------------- | -------------------- | ---------------------------------------------- |
| 00:00 ~ 00:10 | 교육 개요                | API Gateway와 APIgen 역할 구분                      |
| 00:10 ~ 00:45 | API Gateway 기본 사용    | 서버 그룹, 서비스 그룹, API, 채널, 인증 등록                  |
| 00:45 ~ 01:00 | API Gateway 배포/테스트   | 편집권한 획득, 수정, 배포, curl 테스트                      |
| 01:00 ~ 01:10 | 휴식                   |                                                |
| 01:10 ~ 01:25 | APIgen 기본 구조         | API, Block, Provider 개념                        |
| 01:25 ~ 01:45 | APIgen DB API 생성     | DB 속성, DB SQL, DB Provider, Query Parameter 매핑 |
| 01:45 ~ 01:55 | APIgen 외부 API 연동     | Interface 등록, REST Provider, SetPath 설정        |
| 01:55 ~ 02:00 | XML/JSON 응답 설정 및 Q&A | API Type, Response 전문변환, 배포 확인                 |

---

# 3. API Gateway 교육 상세

## 3-1. API Gateway 개요

목적:

* 대내외 API 연계 등록 및 관리
* API 유량 모니터링
* API 인증 및 접근 제어
* Backend API를 Gateway URL로 중계
* 외부 노출 Path와 내부 API Path 분리

---

## 3-2. API Gateway 사용 절차

| 단계 | 내용                |
| -- | ----------------- |
| 1  | API 서버 그룹 등록      |
| 2  | API 서비스 그룹 등록     |
| 3  | API 등록            |
| 4  | API Path 변경       |
| 5  | 채널 등록             |
| 6  | API Key 또는 JWT 발급 |
| 7  | 배포                |
| 8  | curl 테스트          |

---

## 3-3. 배포 절차

```text
편집권한 획득
→ 수정
→ 저장
→ 승인 요청
→ 배포
→ Gateway URL 테스트
```

---

## 3-4. 테스트 방법

```bash
curl -X GET "https://{gateway-url}/{registered-api-path}" \
  -H "x-api-key: {api-key}"
```

또는 JWT 사용 시:

```bash
curl -X GET "https://{gateway-url}/{registered-api-path}" \
  -H "Authorization: Bearer {jwt-token}"
```

확인 항목:

| 항목      | 확인 내용                         |
| ------- | ----------------------------- |
| Path    | Gateway 등록 Path로 정상 호출되는지     |
| Routing | Backend API와 동일한 응답이 내려오는지    |
| Header  | 인증 Header가 정상 반영되는지           |
| Status  | 200, 401, 403, 404 등 응답 코드 확인 |
| Log     | Gateway 유량 및 오류 로그 확인         |

---

# 4. APIgen 교육 상세

## 4-1. APIgen 개요

APIgen은 API 생성 단위에서 Block과 Provider를 조합하여 API를 구성하는 방식입니다.

목적:

* DB 조회 결과를 API로 제공
* 외부/내부 API를 호출하는 API 생성
* API 요청/응답 전문변환
* JSON/XML 응답 타입 설정
* Query Parameter, Body, Header 값을 Provider 요청값으로 매핑

업로드 가이드 기준으로 APIgen은 DB 속성 등록, DB SQL 등록, API 등록, Block 배치, Provider 연결 순서로 DB 기반 API를 생성합니다. 

---

## 4-2. APIgen 핵심 개념

| 개념            | 설명                                        |
| ------------- | ----------------------------------------- |
| API           | 외부에서 호출 가능한 API Endpoint                  |
| Block         | API 처리 흐름의 실행 단위                          |
| Start Block   | API 호출 시 최초 실행되는 Block                    |
| Simple Block  | 일반 처리용 Block                              |
| Provider      | 실제 DB 조회 또는 외부 API 호출을 수행하는 실행 컴포넌트       |
| DB Provider   | 등록된 DB SQL을 실행하는 Provider                 |
| REST Provider | 등록된 Interface를 기준으로 외부 API를 호출하는 Provider |
| 전문변환          | Request/Response 데이터 매핑 및 변환 설정           |

---

# 5. APIgen DB API 생성 교육

## 5-1. DB API 생성 절차

| 단계 | 메뉴             | 작업                                             |
| -- | -------------- | ---------------------------------------------- |
| 1  | 수정 등록          | 편집 권한 획득                                       |
| 2  | DB 속성          | DB URL, 계정, Timeout, MyBatis 설정 등록             |
| 3  | DB SQL 관리      | SQL ID, SQL명, Target DB, SQL Type, SQL Text 등록 |
| 4  | API 관리         | API ID, API명, API Path, Method, Start Block 설정 |
| 5  | Flow Map       | Simple Block, DB Provider 배치                   |
| 6  | Block 설정       | Simple Block의 Executor로 DB Provider 연결         |
| 7  | DB Provider 설정 | 타겟 DB SQL 지정                                   |
| 8  | 전문변환           | Query Parameter 값을 SQL 변수로 매핑                  |
| 9  | 배포             | 수정등록 메뉴에서 API 배포                               |

---

## 5-2. 교육 포인트

### DB 속성 등록

* DB URL 입력
* 접속 계정 정보 입력
* 비밀번호 암호화 저장
* Timeout 기본값 확인
* MyBatis 설정 필요 시 추가

### DB SQL 등록

* SQL ID, SQL명 입력
* Target DB 선택
* 상세 타입 선택: SQL / Producer / Function
* SQL Type 선택: SELECT / INSERT / UPDATE / DELETE
* SQL Text는 MyBatis 템플릿 문법 기반으로 작성

DB SQL은 Target DB를 선택하고 SQL Type과 SQL Text를 등록한 뒤 수정등록 메뉴에서 배포하는 방식입니다. 

---

## 5-3. Query Parameter 매핑 예시

예시 호출:

```text
/api/dbselect?limit=1&offset=3
```

SQL 예시:

```sql
SELECT *
FROM sample_table
LIMIT #{limit}
OFFSET #{offset}
```

전문변환 설정:

| SQL 변수 | 입력 위치           | 변환 함수              |
| ------ | --------------- | ------------------ |
| limit  | Query Parameter | ORG-REQ-Q + TO-INT |
| offset | Query Parameter | ORG-REQ-Q + TO-INT |

가이드에서는 DB Provider의 전문변환 Request Body에서 SQL 변수에 Query Parameter 값을 할당하고, TO-INT 함수로 형 변환하는 방식으로 설명합니다. 

---

# 6. APIgen 외부 API 연동 교육

## 6-1. 외부 API 연동 절차

| 단계 | 메뉴               | 작업                                      |
| -- | ---------------- | --------------------------------------- |
| 1  | 수정 등록            | 편집 권한 획득                                |
| 2  | 인터페이스 관리         | Interface ID, Base URL 등록               |
| 3  | API 관리           | API ID, API명, API Path, Start Block 설정  |
| 4  | Flow Map         | REST Provider 배치                        |
| 5  | Block 설정         | Simple Block Executor에 REST Provider 연결 |
| 6  | REST Provider 설정 | Interface 선택, SetPath 입력                |
| 7  | 저장/배포            | API 저장 후 수정등록 메뉴에서 배포                   |

외부 API 연동 가이드는 Interface를 먼저 등록하고, REST Provider에서 해당 Interface와 SetPath를 지정하는 방식으로 구성됩니다. 

---

# 7. XML / JSON 응답 타입 설정 교육

## 7-1. API Type 설정

| API Type | 의미      |
| -------- | ------- |
| 기본 REST  | JSON 응답 |
| XML      | XML 응답  |

API Type에서 응답 값을 REST/JSON 또는 XML로 반환할지 선택할 수 있으며, 기본값은 REST로 JSON 반환 의미로 설명됩니다. 

---

## 7-2. Response 전문변환 설정

교육 항목:

* Flow Map에서 Block 선택
* 전문변환 탭 이동
* Response 탭 선택
* HTTP Status 200 설정
* Body 데이터 매핑
* Body 전체 조회 시 Key에 `*` 지정
* 저장 후 API 배포

---

# 8. 최종 실습 시나리오

## 실습 1. Gateway API 등록 및 호출

목표:

```text
Client → API Gateway → Backend API
```

수행:

* API 서버 그룹 등록
* API 서비스 그룹 등록
* API 등록
* API Key 또는 JWT 발급
* curl 호출 테스트

---

## 실습 2. APIgen DB 조회 API 생성

목표:

```text
Client → APIgen API → Simple Block → DB Provider → DB SQL → Response
```

수행:

* DB 속성 등록
* DB SQL 등록
* API 등록
* Simple Block 배치
* DB Provider 배치
* Query Parameter 매핑
* API 배포 및 호출 테스트

---

## 실습 3. APIgen 외부 API 연동

목표:

```text
Client → APIgen API → Simple Block → REST Provider → External API
```

수행:

* Interface 등록
* API 등록
* REST Provider 배치
* Interface 선택
* SetPath 설정
* API 배포 및 호출 테스트

---

# 9. 교육 후 기대 효과

| 구분            | 기대 효과                                     |
| ------------- | ----------------------------------------- |
| API Gateway   | API 등록, 인증, 배포, 테스트 가능                    |
| APIgen DB     | DB SQL 기반 API 생성 가능                       |
| APIgen 외부 API | Interface + REST Provider 기반 외부 API 연동 가능 |
| 전문변환          | Query Parameter, Body, Response 매핑 가능     |
| XML/JSON      | 응답 타입 설정 및 변환 구조 이해                       |
