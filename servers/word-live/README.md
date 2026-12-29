# 히든워드 실시간 유사도 중간 서버

`worker.js`를 Cloudflare Worker로 올리고, 비밀값 `GEMINI_KEY`에 제미나이 API 키를 넣는다. 키는 이 저장소에 적지 않는다.

- 게임은 점수표에 없는 짝만 이 서버로 보낸다. 보내는 것은 정답과 힌트 낱말뿐이다.
- 주소는 `standalone/the-dilemma/dp/lib/word-ai.js`의 `LIVE`에 적는다. 비어 있으면 연결하지 않는다.
- 늦거나, 오류가 나거나, 사용량이 다 차면 게임이 저절로 기기 안의 AI로 잰다.
- 검사: `node standalone/the-dilemma/test/live.js` (제미나이는 흉내로 바꿔 돌린다)
