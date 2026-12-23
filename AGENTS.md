# AGENTS.md — 이 프로젝트를 고치는 에이전트를 위한 안내

Claude Code, Codex, Copilot, 그 밖의 코딩 에이전트가 이 저장소에서 일할 때 따르는 규칙입니다.
이 프로그램은 **누구나** 쓰는 도구이고, 사용자가 자기 에이전트에게 말로 부탁해 고쳐 쓰도록 만들었습니다.

## 1. 지켜야 할 것

1. **기록은 기기 밖으로 나가지 않는다.** 저장은 `localStorage`(`jeonin-quest:v1`)와 사용자가 내려받는 파일뿐입니다. 서버, 분석 도구, 외부 API 호출, 외부 글꼴·스크립트를 더하지 마세요.
2. **AI를 직접 부르지 않는다.** AI 코치는 프롬프트를 만들어 사용자가 복사하게 합니다. API 키를 받는 기능을 만들고 싶다면 먼저 사용자와 이야기하고, 키를 저장소나 기록에 남기지 마세요.
3. **AI는 비계다.** AI 관련 문구와 프롬프트는 답을 대신 주기보다 질문으로 이끌고, 숙제를 대신 해 주지 않게 씁니다 ([docs/PHILOSOPHY.md](docs/PHILOSOPHY.md) 8절).
4. **경쟁을 넣지 않는다.** 순위표, 남과의 비교, 연속 기록이 끊기면 벌을 주는 장치는 설계 원칙에 어긋납니다 (7절).
5. **개인정보를 넣지 않는다.** 예시 기록과 퀘스트 도서관은 가상 인물과 일반적인 내용만 씁니다. 이름, 학교, 연락처, 학번 같은 것을 커밋하지 마세요.
6. **근거를 지어내지 않는다.** 교육철학이나 연구를 더할 때는 실제 책·논문 정보를 적고, 확인하지 못한 인용문을 따옴표로 넣지 마세요.
7. **두 언어를 함께.** 화면 문구는 `src/i18n/ko.js`와 `en.js`에 같은 키로 넣습니다. 시험이 키와 `{자리표시}`가 같은지 확인합니다.
8. **누구나 쓸 수 있게.** 버튼은 44px 넘게, 이미지·그림에는 `aria-label`, 색만으로 뜻을 전하지 않기, 키보드로 모든 기능 쓰기.
9. **시험을 통과시킨다.** `npm test`가 통과해야 합니다. 계산을 바꾸면 시험도 함께 고치세요.

## 2. 구조

```
src/core/      순수 함수 (브라우저와 Node 양쪽에서 돔). 화면 코드를 넣지 않는다.
  model.js     DOMAINS(6영역), VIRTUES(8덕목), 레벨 곡선, 날짜
  habits.js    연속 기록, 습관 힘
  growth.js    XP 규칙(XP 상수), 사건 목록, 균형 지수, computeStats
  achievements.js, coach.js, report.js
  state.js     상태 모양, sanitizeState(불러온 값 검사), 바꾸기 함수
src/data/      library.js(퀘스트 도서관), demo.js(예시 기록)
src/i18n/      사전과 makeT
src/app.js     화면 그리기와 입력 (상태 변경은 state.js 함수로만)
src/store.js   localStorage와 백업 파일
tests/         node:test
```

상태는 기록(퀘스트, 습관 체크, 성찰)만 저장하고 XP·레벨은 저장하지 않습니다. 언제나 `computeStats(state)`로 다시 계산합니다.

## 3. 자주 받는 부탁

- **퀘스트 도서관에 더하기**: `src/data/library.js`에 `id`, `domains`, `virtues`, `difficulty`, `forOthers`, `ko`, `en`을 넣습니다. 두 언어의 단계 수가 같아야 합니다.
- **덕목 바꾸기** (학교·기관 맞춤): `VIRTUES`와 두 사전의 `virtue.*`를 바꿉니다. 옛 백업에 있던 덕목은 불러올 때 버려집니다. `docs/PHILOSOPHY.md` 4절도 고칩니다.
- **언어 더하기**: `src/i18n/xx.js`를 만들고 `index.js`의 `DICTIONARIES`, `LANGUAGES`에 더합니다. 사전 키 시험에 새 언어도 넣으세요.
- **업적 더하기**: `src/core/achievements.js`에 `{ id, icon, test }`, 사전에 `ach.<id>.name`, `ach.<id>.desc`.
- **상태 모양 바꾸기**: `SCHEMA_VERSION`을 올리고 `sanitizeState`에서 옛 모양을 새 모양으로 옮기세요. 사용자의 백업이 계속 열려야 합니다.

## 4. 확인

```sh
npm test
python3 -m http.server 8080   # 화면 확인
```
