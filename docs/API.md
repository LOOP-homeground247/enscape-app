# 영수짝 모바일 API 명세

모바일 앱이 호출하는 API입니다. 대부분 `/api` 요청은 Next.js가 `BACKEND_URL`의 백엔드로 프록시합니다. 금액 검산 `POST /api/receipts/validate-amounts`는 Next.js가 직접 처리합니다. 영수증 인식은 기본 OCR 모델인 Gemini로 수행합니다.

기준 화면은 모바일 영수증 등록 흐름입니다. 재무팀 웹 화면용 API는 포함하지 않습니다.

## 공통

- Base URL: `/api`
- 인증: 로그인 후 발급된 JWT를 `Authorization: Bearer <token>`으로 보냅니다. 같은 토큰을 `yeongsujjak_token` 쿠키에도 담아 화면 진입을 확인합니다.
- 응답 형식: `application/json`
- 파일 업로드: `multipart/form-data`
- 오류 형식:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "프로젝트는 필수입니다."
  }
}
```

| HTTP | code | 의미 |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | 요청 값 오류 |
| 401 | `UNAUTHORIZED` | 인증 필요 또는 아이디·비밀번호 불일치 |
| 404 | `NOT_FOUND` | 대상 없음 |
| 409 | `CONFLICT` | 이미 사용 중인 아이디 |
| 413 | `FILE_TOO_LARGE` | 파일 용량 초과 |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | 허용되지 않은 파일 형식 |
| 503 | `OCR_UNAVAILABLE` | 영수증 인식 불가 |

카드번호와 카드 소유자는 요청·응답·저장 대상이 아닙니다.

비밀번호는 응답에 포함하지 않습니다. 서버는 비밀번호를 해시로만 저장합니다.

## 인증

JWT는 HS256으로 서명합니다. 비밀키는 환경 변수 `JWT_SECRET`입니다. 로컬 개발에서 값이 없으면 개발용 기본값을 사용합니다. 운영에서는 반드시 별도 값을 넣습니다.

토큰 유효 기간은 7일입니다. 페이로드에는 `sub`(사용자 id), `username`, `name`, `department`, `role`, `iat`, `exp`를 넣습니다.

로그인·회원가입 성공 시 서버는 JSON으로 토큰을 반환하고, `HttpOnly` 쿠키 `yeongsujjak_token`에도 같은 JWT를 저장합니다. 앱은 토큰을 브라우저에 보관하고 이후 API 요청에 Bearer로 붙입니다.

### `POST /api/auth/signup`

부서, 이름, 아이디, 비밀번호로 계정을 만듭니다.

요청:

```json
{
  "department": "시스템개발팀",
  "name": "홍길동",
  "username": "hong",
  "password": "receipt123"
}
```

| 필드 | 규칙 |
| --- | --- |
| `department` | 필수. 앞뒤 공백을 제거한 뒤 `GET /api/departments` 목록에 있는 부서명 |
| `name` | 필수. 앞뒤 공백을 제거한 뒤 1자 이상 |
| `username` | 필수. 영문 소문자, 숫자, `_`만 허용. 3~20자 |
| `password` | 필수. 8자 이상 |

응답 `201`:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "tokenType": "Bearer",
  "expiresIn": 604800,
  "user": {
    "id": "usr_01",
    "username": "hong",
    "name": "홍길동",
    "role": "일반 사원",
    "department": "시스템개발팀"
  }
}
```

이미 있는 아이디면 `409 CONFLICT`입니다.

### `POST /api/auth/login`

아이디와 비밀번호를 확인하고 JWT를 발급합니다.

요청:

```json
{
  "username": "hong",
  "password": "receipt123"
}
```

응답 `200`: 회원가입 성공과 같은 형식입니다.

아이디가 없거나 비밀번호가 틀리면 `401 UNAUTHORIZED`와 `아이디 또는 비밀번호가 올바르지 않습니다.`를 반환합니다.

### `POST /api/auth/logout`

쿠키의 JWT를 삭제합니다. 앱은 브라우저에 보관한 토큰도 지운 뒤 로그인 화면으로 이동합니다.

응답 `200`:

```json
{
  "ok": true
}
```

### 인증이 필요한 요청

`GET /api/me`를 포함한 보호 API는 아래 중 하나로 요청자를 식별합니다.

1. `Authorization: Bearer <JWT>`
2. 쿠키 `yeongsujjak_token`

토큰이 없거나 서명이 틀리거나 만료되었거나, 토큰의 사용자가 더 이상 없으면 `401 UNAUTHORIZED`입니다. `Authorization` 헤더가 유효하지 않아도 쿠키의 JWT가 유효하면 쿠키로 인증합니다. 앱은 이 응답을 받으면 저장된 로그인 정보를 지우고 로그인 화면으로 보냅니다.

## 현재 사용자

### `GET /api/me`

헤더의 직원 정보를 채웁니다. 로그인한 사용자만 호출할 수 있습니다.

응답:

```json
{
  "id": "usr_01",
  "username": "hong",
  "name": "홍길동",
  "role": "일반 사원",
  "department": "시스템개발팀"
}
```

## 부서 목록

### `GET /api/departments`

회원가입 화면의 부서 선택에 사용합니다. 로그인 없이 호출할 수 있습니다. 서버는 조직도 부서 데이터를 내려 주며, 회사 루트인 `(주)인스케이프`는 포함하지 않습니다.

응답:

```json
{
  "items": [
    {
      "id": "69",
      "name": "시스템개발팀"
    }
  ]
}
```

## 사원 검색

### `GET /api/employees?query=`

사내 동반자 검색에 사용합니다. `query`는 이름 또는 부서입니다. 빈 문자열이면 빈 목록을 반환합니다. 서버는 조직도 사원 데이터를 검색합니다.

응답:

```json
{
  "items": [
    {
      "id": "emp_69_1",
      "name": "김민수",
      "department": "시스템개발팀"
    }
  ]
}
```

이름만으로 직원을 확정하지 않습니다. 동명이인이 있으면 모두 반환합니다.

## 프로젝트

### `GET /api/projects`

사용 정보 화면의 프로젝트 선택에 사용합니다. 서버는 프로젝트 목록을 `id`와 `name`으로 내려 줍니다. `id`는 프로젝트 번호, `name`은 프로젝트명입니다.

응답:

```json
{
  "items": [
    {
      "id": "CSP2609007",
      "name": "LGES NFF FDC Data 생성 및 PC 부하 모니터링 개발"
    }
  ]
}
```

## 비용 계정

### `GET /api/expense-categories`

계정과목과 세부계정을 제공합니다. 목록은 서버의 계정 데이터를 기준으로 하며, 세부계정이 없는 계정은 `subs`가 빈 배열입니다.

응답:

```json
{
  "items": [
    {
      "account": "부가세대급금",
      "subs": []
    },
    {
      "account": "(판)복리후생비",
      "subs": [
        { "name": "조식대" },
        { "name": "중식대" }
      ]
    }
  ]
}
```

## OCR 모델

### `GET /api/ocr/models`

앱이 기본 Gemini 모델을 고를 때 사용합니다. 화면에는 모델 선택을 표시하지 않습니다.

응답:

```json
{
  "items": [
    {
      "id": "gemini-4-carbon",
      "name": "Gemini 4 Carbon",
      "provider": "Google",
      "description": "영수증 사진에서 항목을 읽습니다.",
      "configured": true
    }
  ]
}
```

## 영수증 인식

### `POST /api/receipts/recognize`

영수증 사진 한 장을 보내 초안 값을 받습니다. 전표 값과 직원 이름은 보내지 않습니다. 서버는 LLM으로 사진 속 영수증을 찾고, 여러 장이면 장마다 나눠 읽습니다.

요청: `multipart/form-data`

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `file` | file | 영수증 이미지. `image/*` |
| `model` | string | 선택. OCR 모델 id. 앱은 Gemini 모델을 보냅니다. 생략하면 사용 가능한 첫 모델 |

응답:

```json
{
  "items": [
    {
      "doc": "카드매출전표",
      "tax": "taxable",
      "aiNote": "",
      "values": {
        "biz": "312-00-04175",
        "merchant": "가람한식당",
        "date": "2026-12-16",
        "approval": "30418826",
        "total": 66000,
        "supply": 60000,
        "exempt": 0,
        "vat": 6000
      },
      "states": {
        "biz": "ai",
        "merchant": "ai",
        "date": "ai",
        "approval": "ai",
        "total": "ai",
        "supply": "ai",
        "exempt": "ai",
        "vat": "ai"
      },
      "image": null
    }
  ]
}
```

한 사진에 영수증이 여러 장이면 `items`가 여러 건이고, 각 항목의 `image`에 잘라 낸 원본이 들어갑니다.

```json
{
  "image": {
    "mimeType": "image/jpeg",
    "name": "receipt-1.jpg",
    "base64": "/9j/4AAQSkZJRgABAQ..."
  }
}
```

규칙:

- 읽지 못한 필드는 키를 생략하거나 값을 `null`로 둡니다. `0`으로 채우지 않습니다.
- `states`의 값은 `ai`, `entered`, `unknown`, `na`, `zero`, `calculated`입니다.
- `doc`은 `미확인`, `카드매출전표`, `현금영수증`, `세금계산서/계산서`, `카드사 이용확인서`, `거래명세표`, `주문내역`, `간이영수증`, `해외 영수증`, `기타` 중 하나입니다.
- `tax`는 `unknown`, `taxable`, `exempt`, `mixed`, `foreign` 중 하나입니다.
- `aiNote`는 손글씨 비고 초안입니다. 계정과목이나 금액에 자동 반영하지 않습니다.
- 사진에 영수증이 한 장이면 `items`는 1건이고 앱은 올린 원본을 그대로 씁니다.
- 사진에 영수증이 여러 장이면 앱은 `items` 수만큼 등록 건을 만들고, 잘린 그림을 각 건의 원본으로 씁니다.
- 인식에 실패하면 `503 OCR_UNAVAILABLE`을 반환합니다. 앱은 빈 초안으로 항목 확인 화면을 엽니다.

서버는 요청한 OCR 모델로 영수증을 읽고, 읽은 항목만 초안에 채웁니다. 앱은 Gemini를 기본으로 사용합니다.

## 금액 검산

### `POST /api/receipts/validate-amounts`

항목 확인 화면에서 총 결제금액, 과세 공급가액, 면세 물품가액, 부가세를 규칙으로 검산합니다. Next.js가 처리하며 백엔드와 LLM은 호출하지 않습니다. 원본 인식값은 바꾸지 않고 계산 후보와 결과만 반환합니다. 항목 확인 화면은 같은 규칙을 화면에서도 바로 계산합니다.

요청:

```json
{
  "currency": "KRW",
  "tax": "mixed",
  "compositionComplete": true,
  "samePaymentScope": true,
  "values": {
    "total": "18000",
    "supply": "10000",
    "exempt": "",
    "vat": "1000"
  },
  "states": {
    "total": "ai",
    "supply": "ai",
    "vat": "ai"
  }
}
```

응답:

```json
{
  "currency": "KRW",
  "validationStatus": "DERIVED",
  "difference": null,
  "independentlyVerified": false,
  "suggestions": [
    {
      "field": "exempt",
      "value": "7000",
      "source": "CALCULATED",
      "formula": "T - S - V",
      "dependencies": ["total", "supply", "vat"],
      "requiresConfirmation": true
    }
  ],
  "netAmount": "17000",
  "expenseAmount": "17000",
  "expenseStatus": "CALCULATED",
  "warnings": [],
  "message": "면세 물품가액 계산 후보: 7,000원 (18,000 − 10,000 − 1,000). 영수증 또는 거래 내역을 확인한 후 적용해 주세요.",
  "blocksProceed": false
}
```

규칙:

- 빈 값과 `null`은 미확인이고, 명시적 `0`과 구분합니다.
- `T = S + E + V`는 세액 구성이 확인된 경우에만 검산·역산에 사용합니다.
- 네 값이 모두 독립 입력이고 합계가 같으면 `MATCHED`입니다.
- 한 항목만 비어 있으면 계산 후보를 만들고 `DERIVED`로 둡니다. 사용자가 적용해도 출처는 `calculated`로 남기며 `MATCHED`로 보지 않습니다.
- 합계가 다르면 `MISMATCH`, 음수·형식 오류·부가세가 총액보다 크면 `INVALID`입니다.
- `INVALID`, `MISMATCH`이면 다음 단계와 제출을 막습니다.
- 부가세 제외 금액과 비용처리 금액은 `총 결제금액 - 부가세`입니다. 총액이나 부가세가 계산 후보이면 잠정값입니다.

## 영수증 제출

### `POST /api/receipts`

직원이 확인한 영수증을 재무팀 검증 대상으로 등록합니다. 비용처리 금액은 서버가 `총 결제금액 - 부가세`로 다시 계산합니다. 둘 중 하나라도 없으면 `null`입니다.

요청: `multipart/form-data`

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `payload` | JSON string | 아래 제출 본문 |
| `receipt` | file | 영수증 원본 |
| `evidence` | file[] | 추가 증빙. 이미지 또는 PDF |

`payload`:

```json
{
  "doc": "카드매출전표",
  "tax": "taxable",
  "values": {
    "biz": "312-00-04175",
    "merchant": "가람한식당",
    "date": "2026-12-16",
    "approval": "30418826",
    "total": "66000",
    "supply": "60000",
    "exempt": "0",
    "vat": "6000"
  },
  "states": {
    "biz": "entered",
    "merchant": "entered",
    "date": "entered",
    "approval": "entered",
    "total": "entered",
    "supply": "entered",
    "exempt": "zero",
    "vat": "entered"
  },
  "account": "(판)복리후생비",
  "sub": "중식대",
  "project": "공통 업무",
  "people": [
    {
      "name": "김민수",
      "type": "사내",
      "detail": "기술팀"
    }
  ],
      "note": "",
      "evidenceChoice": "no",
      "compositionComplete": true
    }
```

`people.type`은 `사내` 또는 `외부`입니다. 사원 검색으로 고른 사람은 `사내`, 직접 입력한 사람은 `외부`입니다.

응답:

```json
{
  "id": "rcpt_001",
  "status": "검증 대기",
  "issues": [],
  "netAmount": 60000,
  "submittedAt": "2026-12-19T06:00:00.000Z"
}
```

상태 규칙:

- 미확인 값, 세액 구성 미확인, 계산값 사용, 추가 증빙 첨부처럼 재무 확인이 필요한 항목이 있으면 `확인 요청`
- 금액 합계 불일치나 잘못된 금액은 제출을 거절합니다
- 그 외에는 `검증 대기`

서버는 같은 규칙으로 상태를 정하고 제출 목록을 저장합니다.

## 내 영수증

### `GET /api/receipts?status=`

홈 목록에 사용합니다. `status`는 `all`, `검증 대기`, `확인 요청`입니다. 생략하면 전체입니다.

응답:

```json
{
  "items": [
    {
      "id": "rcpt_001",
      "merchant": "가람한식당",
      "date": "2026-12-16",
      "sub": "중식대",
      "total": 66000,
      "status": "검증 대기",
      "submittedAt": "2026-12-19T06:00:00.000Z"
    }
  ]
}
```

서버는 로그인한 사용자가 제출한 영수증만 반환합니다.

## 화면과 API 대응

| 화면 | 호출 |
| --- | --- |
| 회원가입 부서 선택 | `GET /api/departments` |
| 회원가입 | `POST /api/auth/signup` |
| 로그인 | `POST /api/auth/login` |
| 로그아웃 | `POST /api/auth/logout` |
| 앱 셸 | `GET /api/me` |
| 내 영수증 | `GET /api/receipts` |
| 촬영 화면 기본 모델 확인 | `GET /api/ocr/models` |
| 촬영 후 항목 확인 | `POST /api/receipts/recognize` |
| 항목 확인 금액 검산 | Next.js `POST /api/receipts/validate-amounts` |
| 동반 인원 검색 | `GET /api/employees` |
| 프로젝트 선택 | `GET /api/projects` |
| 계정 선택 | `GET /api/expense-categories` |
| 제출 | `POST /api/receipts` |

## 아직 연결하지 않는 것

- ERP 전표 등록과 전표 수정
- 재무팀 확인 `PATCH`
- 카드번호 비교

이 항목들은 모바일 등록 흐름의 제출 이후 단계입니다.
