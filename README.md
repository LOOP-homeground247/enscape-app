# 영수짝

직원이 휴대폰에서 영수증을 등록하고 재무팀에 제출하는 모바일 웹 앱입니다.

## 실행

```bash
npm install
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다. 3000번 포트가 사용 중이면 `npm run dev -- --port 4100`처럼 다른 포트를 지정합니다.

## 문서

- [개발 작업 목록](docs/TASKS.md)
- [모바일 API 명세](docs/API.md)

## 범위

모바일 등록 흐름만 구현합니다. 웹 재무팀 화면은 포함하지 않습니다. OCR과 기준정보 API는 명세에 맞춰 로컬 어댑터로 동작합니다.
