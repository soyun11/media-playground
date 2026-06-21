# Media Playground (LA-6)

> Canvas 기반 비디오·텍스트 편집기 — 요소 추가/이동/회전/크기조절/clip, localStorage 자동 저장·복원 구현.
> 충남대학교 웹프로그래밍 수업 과제 (개인 프로젝트)

## Features
- 비디오/텍스트 요소 추가, 드래그로 이동
- 더블클릭으로 비디오 회전, 마우스 휠로 확대/축소
- 마우스 오버/아웃 시 비디오 자동 재생/정지
- 방향키(↑/↓)로 텍스트 크기 조절
- 속성 패널 실시간 반영 (위치, 크기, 회전, 색상, clip 형태)
- **localStorage 자동 저장 및 새로고침 시 복원**
- clip 도형(사각형/원형/삼각형) 적용 및 선택 시 테두리 표시

## Demo
**전체 화면**
![full screen](./screenshots/full-screen.png)

**localStorage에 캔버스 상태가 저장되는 모습**
![localStorage example](./screenshots/localstorage-example.png)

## Tech Stack
`HTML5 Canvas` `Vanilla JavaScript` `CSS` `localStorage`

## Note
데모에 사용된 예시 영상은 방송 저작권 문제로 포함하지 않았습니다. 직접 실행 시 `index.html`의 `videoSrc` 옵션에 본인이 보유한 mp4 파일 경로를 추가해서 사용할 수 있습니다.