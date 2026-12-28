# 전인 퀘스트 · Whole Person Quest

**독학·습관·인성·통섭을 AI와 함께 키우는, 누구나 쓸 수 있는 게임형 성장 프로그램**

배움(지), 인성(덕), 몸(체), 기술(기), 창작(예), 기여(공). 여섯 영역을 고르게 키우는 퀘스트를 스스로 정하고,
작은 습관으로 인성 덕목을 기르고, 하루를 돌아보며, AI를 "답을 주는 기계"가 아니라 "질문으로 받쳐 주는 공부 짝꿍"으로 씁니다.
나의 성장이 남과 세상에 닿도록 사명 한 문장을 늘 곁에 둡니다.

- **설치 없음, 계정 없음, 서버 없음.** 브라우저에서 바로 열어 쓰고, 기록은 내 기기에만 남습니다.
- **휴대폰에서도 편하게.** 아래쪽 메뉴, 큰 버튼, 다크 모드, 홈 화면에 추가 지원.
- **누구나.** 한국어와 영어를 지원하고, 화면 읽기 프로그램과 키보드로도 쓸 수 있게 만들었습니다.
- **교육철학에 기대어.** 기능마다 근거가 된 사상과 연구를 [docs/PHILOSOPHY.md](docs/PHILOSOPHY.md)에 적었습니다.
- **에이전트와 함께 키우는 오픈소스.** Claude Code, Codex, Copilot 같은 코딩 에이전트가 고칠 수 있게 [AGENTS.md](AGENTS.md)에 규칙을 모았습니다.

## 무엇을 할 수 있나

| 탭 | 하는 일 |
|---|---|
| ☀️ 오늘 | 오늘 할 습관 체크, 진행 중인 퀘스트, 코치의 한마디 |
| 🗺️ 퀘스트 | 내 퀘스트 만들기(영역·덕목·난이도·단계), 퀘스트 도서관 12개, 마칠 때 배운 점과 AI 사용 방식 적기 |
| 🔁 습관 | 매일 또는 주 n회 습관, "언제·어디서" 실행 계획, 연속 기록, 습관 힘, 최근 14일 |
| 📓 성찰 | 고마운 것, 배운 것, 남을 위해 한 일, 내일 나아질 한 가지, 실천한 덕목 |
| 🌳 성장 | 여섯 영역 레이더 그림, 전인 균형 지수, 인성 8덕목, 업적 13개 |
| 🤖 AI 코치 | 기기 안에서 만드는 조언, 어떤 AI에든 붙여 넣는 주간 코칭 프롬프트, AI와 함께 자라는 다섯 원칙 |
| ⚙️ 설정 | 이름·사명·언어, 백업 내려받기·불러오기, 주간 보고서(Markdown), 예시 기록, 교육철학 요약 |

### XP는 이렇게 쌓입니다

- 퀘스트: 난이도 × 30 + 단계마다 10 (최대 5단계)
  - **통섭 보너스**: 영역이 하나 늘 때마다 +25%
  - **이타 보너스**: 남이나 세상을 위한 퀘스트 +20%
  - **성찰 보너스**: 배운 점을 20자 넘게 적으면 +10%
- 습관 체크 한 번: 10 XP (습관의 영역으로)
- 성찰 일지: 15 + 채운 칸마다 5 XP (덕 영역으로)

모든 값은 저장된 기록에서 매번 다시 계산합니다. 체크를 지우면 XP도 빠지므로 숫자를 부풀릴 이유가 없습니다.
순위표나 남과의 비교는 일부러 넣지 않았습니다. 이유는 [교육철학](docs/PHILOSOPHY.md#7-경쟁-없는-게이미피케이션-자기결정성-이론과-과잉정당화)에 있습니다.

## 교육철학 한눈에

| 기능 | 근거 |
|---|---|
| 퀘스트 + 배운 점, 성찰 일지 | 존 듀이, 경험과 반성적 사고 |
| 습관과 덕목 | 아리스토텔레스, 습관으로 길러지는 덕 |
| 여섯 영역과 균형 지수 | 전인교육, 페스탈로치의 머리·가슴·손, 수기(修己) |
| 인성 8덕목 | 「인성교육진흥법」 제2조 (예, 효, 정직, 책임, 존중, 배려, 소통, 협동) |
| 통섭 보너스 | 에드워드 윌슨, 「통섭」 |
| 사명과 이타 퀘스트 | 「교육기본법」 제2조 홍익인간·인류공영 |
| 경쟁 없는 게임 | 자기결정성 이론(Ryan & Deci), 과잉정당화 효과 |
| AI는 질문으로 받쳐 주는 비계 | 비고츠키 근접발달영역, Wood·Bruner·Ross의 비계, 소크라테스 산파술 |
| 실행 계획, 두 번 연속 거르지 않기 | Gollwitzer(1999) 실행 의도, Lally 외(2010) 습관 형성 연구 |

자세한 설명과 책·논문 정보: [docs/PHILOSOPHY.md](docs/PHILOSOPHY.md)

## 바로 쓰기

GitHub Pages가 켜져 있다면 저장소의 Pages 주소에서 바로 쓸 수 있습니다.

내 컴퓨터에서 열려면 (ES 모듈을 쓰므로 파일을 더블클릭하는 대신 작은 서버로 엽니다):

```sh
git clone <이 저장소 주소>
cd jeonin-quest
python3 -m http.server 8080
# 브라우저에서 http://localhost:8080
```

처음이라면 설정 → "예시 기록 불러오기"로 가상의 2주 기록을 둘러볼 수 있습니다.

### GitHub Pages로 올리기 (저장소 주인)

빌드가 필요 없습니다. 저장소 Settings → Pages → "Deploy from a branch" → `main` / `(root)`를 고르면 됩니다.

## 내 기록과 개인정보

- 기록은 브라우저 `localStorage`(`jeonin-quest:v1`)에만 저장됩니다. 서버, 분석 도구, 외부 글꼴, 광고가 없습니다.
- 이 앱은 AI에 직접 아무것도 보내지 않습니다. 코칭 프롬프트는 내가 복사해서 쓰는 AI에 붙여 넣으며, 배운 점을 넣을지 말지도 내가 고릅니다.
- 기기나 브라우저를 바꾸기 전에 설정에서 백업(JSON)을 내려받으세요. 백업 파일은 저장소에 올리지 않도록 `.gitignore`에 넣어 두었습니다.

## 에이전트와 함께 키우기

이 프로그램은 내 AI 에이전트에게 말로 부탁해 고쳐 쓰도록 만들었습니다. 예를 들면

- "우리 학교 교훈에 맞춰 덕목을 바꿔 줘"
- "퀘스트 도서관에 역사 공부 퀘스트 다섯 개 더해 줘"
- "일본어 사전을 추가해 줘"

에이전트가 지켜야 할 규칙과 구조는 [AGENTS.md](AGENTS.md)에 있습니다.

## 개발

```sh
npm test        # Node 20 이상, 의존성 없음 (node:test)
```

```
index.html, styles.css, manifest.webmanifest   화면
src/app.js              그리기와 입력
src/core/model.js       영역·덕목, 레벨 곡선, 날짜
src/core/habits.js      연속 기록, 습관 힘
src/core/growth.js      XP 계산, 균형 지수, 통계
src/core/achievements.js 업적
src/core/coach.js       규칙 기반 조언, AI 프롬프트
src/core/report.js      주간 보고서
src/core/state.js       상태 모양과 바꾸기, 불러온 값 검사
src/data/library.js     퀘스트 도서관
src/data/demo.js        예시 기록 (가상 인물)
src/i18n/               한국어·영어 사전
tests/                  단위 시험
docs/PHILOSOPHY.md      교육철학과 참고문헌
```

기여 방법은 [CONTRIBUTING.md](CONTRIBUTING.md)를 보세요.

## 라이선스

MIT. 누구나 쓰고, 고치고, 나눌 수 있습니다.

---

## English

**Whole Person Quest** is an open-source, local-first growth game for anyone who learns on their own.
Set your own quests across six areas (mind, heart, body, craft, art, world), build character through small habits tied to eight virtues,
reflect daily, and use AI as a study partner that asks you questions instead of handing you answers.
No account, no server, no tracking: everything stays in your browser. Korean and English are included.
The design rationale, with references (Dewey, Aristotle, Pestalozzi, E. O. Wilson, Self-Determination Theory, Vygotsky and more), is in [docs/PHILOSOPHY.md](docs/PHILOSOPHY.md) (Korean).
Run `python3 -m http.server` in the folder and open it, or enable GitHub Pages. Tests: `npm test`.

### 브라우저 글자·레이아웃 회귀 검사 / Browser layout regression

기존 Node 단위 테스트와 별도로, 선택적으로 Playwright에서 라이트·다크, 한국어·영어,
1440/768/390/320px 화면의 성장 지도 6개 축 라벨과 모든 7개 탭에 대해 글자 잘림과 가로 넘침을 검사합니다.
빈 기록과 가상 예제만 쓰며 기존 사용자 기록을 변경하지 않습니다.

```sh
python -m pip install playwright
python -m playwright install chromium
# 별도 터미널: python -m http.server 8080
python tests/browser_layout.py http://127.0.0.1:8080/
```
