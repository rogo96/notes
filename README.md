# 번역 모델 학습 기록

번역 모델을 직접 학습시키며 잰 것과 읽은 논문을 한 줄씩 모은 정적 페이지다. `index.html`을 열면 된다.

## 한 줄 더하기

| 무엇 | 파일 | 꼭 있어야 하는 칸 |
|---|---|---|
| 질문 | `data/questions.js` | `id`, `q`, `answer`, `state` |
| 실험 | `data/experiments.js` | `id`, `date`, `title`, `kind`(prompt / 학습 / metric), `changed`(바꾼 것 하나), `predicted`, `judge`(누가 판정했나), `result`, `tier`, `questions`, `topics`, `findings`, `media` |
| 출처 (논문, 모델 카드, 저장소, 회사 글) | `data/papers.js` | `id`, `title`, `date`, `url`, `one`, `tier`, `topics`, `questions`, `findings` |
| 근거 등급 | `data/tiers.js` | `id`, `level`, `desc` |

실험과 논문은 `questions`에 질문의 `id`를 적으면 그 질문 아래에 딸려 나온다. 질문을 더하는 데 코드를 고칠 일은 없다.

## findings의 그림 종류

| `viz` | 쓰는 때 | 칸 |
|---|---|---|
| `bars` | 값 둘 이상을 견줄 때 | `unit`, `items: [{label, value, note}]` |
| `rate` | 맞대결 승률 하나 (0.5가 비김) | `value`, `unit` |
| `split` | 사람이 매긴 승, 무, 패 | `win`, `tie`, `loss` |
| `curve` | 양을 바꿔 가며 잰 값 | `unit`, `points: [{label, value}]` |
| `text` | 숫자로 못 그리는 것 | `text` |

영상은 `media/`에 두고 실험의 `media`에 `{type: "video", src: "media/파일.mp4", caption: "…"}`로 적는다.

주소 끝에 `?open`을 붙이면 모든 줄이 펴진 채로 열린다.

출처 탭의 "올라온 곳" 단추는 `url`의 호스트에서 저절로 만들어진다. 논문이 아닌 것도 `url`만 적으면 같은 줄로 들어간다.

## 첫 화면과 옛 기록 (2026-12-28에 바꿈)

- 탭은 여섯이다: 지금 / 정리 / 실험 / 질문 / 출처 / 옛 기록.
- 정리 탭은 `data/digest.js` 하나로 그린다. 조사한 것을 네 관점(metric, 학습 방법, 모델, 데이터)으로 모은 것이고 관점마다 결론 세 줄, 좋았다고 적힌 것, 안 좋았다고 적힌 것, 못 찾은 것이 있다. 이 파일은 손으로 고치지 않는다. 줄을 더할 때는 이 저장소 밖에 있는 만드는 스크립트의 줄을 고치고 다시 돌린다. 스크립트가 받은 원문에서 그 줄의 수치를 다시 찾으면 근거 3, 못 찾으면 근거 5가 된다.
- 첫 화면은 `data/plan.js` 하나로 그린다. 단계가 끝나면 그 단계의 `status`를 `done`으로 바꾸고 `result`에 나온 것을 한 줄로 적는다. `now`(지금 하는 것 한 줄)와 `updated`도 같이 고친다. status는 `done` `doing` `next` `wait` 가운데 하나다.
- 실험 탭에는 지금 계획의 실험만 나온다. `where`가 "일 (API 파이프라인)"인 줄은 옛 기록 탭으로 간다. 옛 기록은 가장 새 40개만 보이고, 찾기 칸이나 종류를 고르면 전부 나온다.
- 실험 줄은 실행마다가 아니라 결정마다 하나다. 사람이 고른 결과에는 몇 쌍을 봤는지와, 글과 영상만 본 판정인지 음성까지 들은 판정인지를 `judge`에 적는다.
- 옛 기록 탭 맨 위 표는 `data/lessons.js`다.
- 영상은 올리지 않는다. 영상을 보며 고르는 화면은 서버에서만 띄우는 따로 된 도구다.
