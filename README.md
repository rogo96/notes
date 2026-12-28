# 번역 모델 학습 기록

번역 모델을 직접 학습시키며 잰 것과 읽은 논문을 한 줄씩 모은 정적 페이지다. `index.html`을 열면 된다.

## 한 줄 더하기

| 무엇 | 파일 | 꼭 있어야 하는 칸 |
|---|---|---|
| 질문 | `data/questions.js` | `id`, `q`, `answer`, `state` |
| 실험 | `data/experiments.js` | `id`, `date`, `title`, `kind`(prompt / 학습 / 잣대), `changed`(바꾼 것 하나), `predicted`, `judge`(누가 판정했나), `result`, `tier`, `questions`, `topics`, `findings`, `media` |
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
