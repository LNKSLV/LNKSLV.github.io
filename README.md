# 생활 금융 계산기

금융·부동산·직장·생활 계산기를 모은 한국어 정적 웹사이트입니다. HTML, CSS, 순수 JavaScript만 쓰며 프레임워크와 npm 의존성이 없습니다. 새 계산기 페이지는 `node build.js` 생성기로 만듭니다. 나중에 Google AdSense를 붙이는 것을 목표로 하지만 아직 광고 코드는 없습니다. 새 계산기는 별도 사이트가 아니라 이 사이트에 페이지로 추가합니다.

## 파일 구성

| 파일 | 내용 |
| --- | --- |
| `index.html` | 사이트 소개와 계산기 목록 |
| `loan.html` | 대출 이자 계산기 (원리금균등·원금균등·만기일시, 월별 상환 일정표) |
| `savings.html` | 예금·적금 이자 계산기 (단리·월복리, 일반과세 15.4%·세금우대 9.5%·5.9%·1.4%·비과세) |
| `compound.html` | 복리 계산기 (처음 원금 + 매월 적립, 연도별 평가액) |
| `prepayment.html` | 중도상환수수료 계산기 |
| `rent.html` | 전월세 전환 계산기 (주택 법정 전환율 상한, 기준금리 기본값 3.25%) |
| `severance.html` | 퇴직금 계산기 (평균임금 기준, 세전) |
| `vat.html` | 부가세 계산기 (공급가액 ↔ 합계) |
| `percent.html`, `pyeong.html`, `age.html`, `dday.html` | 퍼센트, 평수(평 ↔ ㎡), 만 나이, 날짜(D-day) 계산기. `build.js`가 만든 파일이라 직접 고치지 않음 |
| `about.html`, `privacy.html`, `contact.html` | 사이트 소개, 개인정보처리방침, 문의 |
| `style.css` | 공용 스타일 |
| `calc.js` | 계산 함수와 금액 입력칸 쉼표 처리 (DOM을 쓰지 않음, 브라우저와 node 공용) |
| `ui.js` | 계산기 페이지 공용 화면 처리 (`won`, `moneyValue`, `num`, `class="money"` 칸의 쉼표 표시) |
| `calculators/*.js` | 생성기로 만드는 계산기·체크리스트 설정 (입력 칸, 결과, 계산 또는 체크 항목, 설명 글) |
| `build.js` | 계산기 생성기. 설정으로 페이지를 만들고 `index.html` 목록과 `sitemap.xml`을 다시 씀 |
| `test.js` | 계산 검증 (`node test.js`) |
| `.nojekyll` | GitHub Pages가 Jekyll 변환 없이 파일을 그대로 올리게 함 |

## 로컬에서 미리 보기

`index.html`을 브라우저로 바로 열어도 동작합니다. 실제 서버와 비슷하게 보려면 이 폴더에서 아래 명령을 실행한 뒤 http://localhost:8000 에 접속합니다.

```
python -m http.server 8000
```

계산 검증:

```
node test.js
```

## 계산기 추가하는 법

1. `calc.js`에 계산 함수를 넣고 `module.exports`에 이름을 더합니다. DOM은 쓰지 않습니다.
2. `test.js`에 손으로 계산한 예시로 검증을 넣습니다. 법령·세율 숫자는 출처를 주석에 적습니다.
3. `calculators/percent.js`를 본떠 `calculators/<slug>.js`를 만듭니다.
   - `category`는 `build.js`의 `CATEGORIES`(금융, 부동산, 직장·세금, 생활) 가운데 하나입니다. 분야를 늘리려면 그 목록에 더합니다.
   - `fields`의 `type`은 `number`, `money`(천 단위 쉼표), `date`, `radio`(`options: [[값, 이름], ...]`)입니다.
   - `compute(f)`는 `f.<id>.value`를 읽어 `results`의 id마다 보여 줄 글자를 돌려줍니다. `note`를 돌려주면 결과 아래 안내문이 바뀝니다. 이 함수는 문자열로 페이지에 들어가므로 바깥 변수를 쓰지 말고 `calc.js` 함수와 `won`, `num`, `moneyValue`만 씁니다.
   - `article`은 계산 방법과 주의할 점을 3~4개 단락으로 씁니다. 예시 숫자는 계산기 결과와 맞춥니다.
4. `node test.js`와 `node build.js`를 실행합니다. 생성기는 설정이 빠졌거나 기본값 계산 결과에 NaN, undefined가 나오면 페이지를 쓰기 전에 멈춥니다.
5. 브라우저로 새 페이지를 열어 값을 바꿔 보고, 커밋·푸시합니다.

체크리스트 페이지는 설정에 `kind: 'checklist'`를 넣고 `fields`, `results`, `compute` 대신 `sections: [{ heading: '계약 전', items: [['할 일', '설명'], ...] }, ...]`를 씁니다. 체크 상태는 방문자 브라우저의 localStorage에만 저장되며, 이 내용은 `privacy.html` 2번 항목에 적혀 있습니다.

## 정기 자동 추가

이 컴퓨터의 Claude 앱 예약 작업 '생활 금융 계산기: 매주 계산기 1개 추가'(매주 월요일 오전 9시 무렵, Sonnet 5.5)가 위 절차대로 계산기를 하나 만들고, `node test.js`와 `node build.js`가 통과할 때만 커밋·푸시합니다. 작업 지시문은 `%USERPROFILE%\.claude\scheduled-tasks\calc-site-weekly-calculator\SKILL.md`에 있고, 앱이 꺼져 있으면 다음에 켤 때 실행됩니다. 커밋 안 된 변경이 있으면 아무것도 하지 않고 멈추므로, 손으로 작업할 때는 끝나면 커밋해 두세요.

## GitHub Pages 배포 절차

저장소 이름을 `LNKSLV.github.io`로 만들면 사이트가 https://lnkslv.github.io/ 루트에 열립니다. 루트에 있어야 `robots.txt`와 `sitemap.xml`을 검색엔진이 인정합니다. 아래 명령은 모두 이 폴더에서 실행합니다. `gh`는 LNKSLV 계정으로 로그인되어 있습니다. 2번부터는 외부에 공개되는 단계입니다.

1. 커밋하고 브랜치 이름을 `main`으로 바꿉니다.
   ```
   git add -A
   git commit -m "생활 금융 계산기 첫 공개"
   git branch -M main
   ```
2. 공개 저장소를 만들고 원격으로 연결합니다.
   ```
   gh repo create LNKSLV.github.io --public --source . --remote origin
   ```
3. 푸시합니다.
   ```
   git push -u origin main
   ```
4. Pages를 켭니다(`main` 브랜치 루트에서 배포). 이미 켜져 있으면 409 오류가 나는데 무시해도 됩니다.
   ```
   gh api -X POST repos/LNKSLV/LNKSLV.github.io/pages -f "source[branch]=main" -f "source[path]=/"
   ```
5. 1~10분 뒤 https://lnkslv.github.io/ 에 접속해 확인합니다. 상태는 `gh api repos/LNKSLV/LNKSLV.github.io/pages`의 `status`가 `built`인지로 봅니다.

이후 수정 사항은 커밋하고 `git push`만 하면 자동으로 다시 배포됩니다.

### 나중에 개인 도메인으로 옮길 때

1. 도메인을 구입합니다(결제는 직접).
2. 도메인 업체의 DNS 설정에서 `@`의 A 레코드 4개(`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`)와 `www`의 CNAME(`lnkslv.github.io`)을 등록합니다.
3. 저장소 Settings → Pages → Custom domain에 도메인을 입력하고, 확인이 끝나면 Enforce HTTPS를 켭니다.
4. `sitemap.xml`, `robots.txt`, 각 페이지 canonical 태그의 주소를 새 도메인으로 바꿔 푸시합니다. 서치 콘솔에도 새 도메인을 등록합니다.

## 공개 전에 할 일

- [x] 호스팅 선택: GitHub Pages
- [x] 사이트 이름 확정: 생활 금융 계산기
- [x] 연락처: 이메일 대신 Google 설문지 '생활 금융 계산기 문의'(운영자 구글 드라이브, 이메일 수집 안 함)로 받음. 응답은 설문지의 '응답' 탭에서 확인
- [x] `privacy.html` 시행일: 2026년 12월 10일
- [x] `sitemap.xml`, `robots.txt`, canonical 태그 추가 (https://lnkslv.github.io/ 기준)
- [x] 위 배포 절차 1~5 (2026-12-10 공개)
- [x] 구글 서치 콘솔에 사이트 등록(URL 접두어, HTML 태그 인증), 사이트맵 제출, 첫 페이지 색인 생성 요청. `index.html`의 `google-site-verification` 태그는 지우지 말 것
- [x] 네이버 서치어드바이저에 사이트 등록(HTML 태그 인증), 사이트맵 제출. `index.html`의 `naver-site-verification` 태그는 지우지 말 것
- [ ] 애드센스 신청 전에 개인 도메인 연결을 검토하고 계산기를 더 늘리기. 승인 후 광고 코드와 `ads.txt`를 추가하고, `privacy.html`의 광고·쿠키 항목을 실제 사용하는 서비스에 맞게 고치기
- [ ] 기준금리 재확인: 한국은행 기준금리가 바뀌면 `rent.html`의 기준금리·전환율 기본값과 본문 예시(지금 3.25%, 상한 5.25%)를 고치기
- [ ] 연말정산 체크리스트(`calculators/yearend-tax-checklist.js`): 2027년 1월 국세청 간소화 개통 보도자료가 나오면 '2027년 1월' 묶음의 일정(최종 자료 반영일, 의료비 신고센터 기간)을 보완하고, 2027년 11월 국세청 2027년 귀속 안내가 나오면 숫자를 모두 새로 맞추기(자녀세액공제는 2027년 귀속 10세 이상 등)
- [ ] 전세 계약 체크리스트: 주택도시보증공사 전세반환보증 기준(90%, 60%, 140%, 수도권 7억·그 외 5억)이나 임대차 신고 기준이 바뀌면 고치기
- [ ] 이사 체크리스트: 이사화물 표준약관 원문(공정거래위원회)으로 파손·분실 30일 통지 조항을 한 번 대조하기
- [ ] 다음 계산기 후보: 연봉 실수령액(2027년 4대보험 요율·간이세액표 확인 필요), 대출 한도(DSR, 스트레스 DSR 기준 확인 필요)
- [ ] 세율 재확인: 상호금융 저율과세는 가입 연도별로 세율이 바뀌므로(현재 2030년 가입분까지 정해짐) 세법이 바뀌면 `calc.js`의 `interestTax`와 `savings.html` 설명을 함께 고치기
