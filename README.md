# CryptLab

디스크 암호화를 클릭만으로 배우는 시각 학습 도구. 14챕터 67장면: 섹터 → XOR·AES → 모드·XTS → 키 계층 → 부팅·TPM → 공격 → 누수·변조 → 삭제·숨김 → 제작자 백도어 → 탐정 게임 → 보스전.

`index.html`을 브라우저로 열면 됩니다. 빌드, 서버, 의존성 없음.

화면의 바이트는 `js/crypto.js`의 실제 AES-128 / XTS / SHA-256 / PBKDF2로 계산합니다 (학습용 구현 — 실사용 금지).

## 개발

```
cd dev && npm install        # Playwright (테스트 전용)
node dev/test-crypto.js      # 암호 라이브러리 테스트 벡터
node dev/smoke.js [--fuzz]   # 전 장면 로드 + 클릭 플레이 + 무작위 클릭
node dev/nav-test.js         # 셸 내비게이션
```

챕터 작성 규약은 `dev/GUIDE.md`, 장면별 학습 목표는 `dev/curriculum.json`.
