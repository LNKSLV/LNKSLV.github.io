// calc.js 계산 검증. 실행: node test.js
const assert = require('assert');
const {
  loanSchedule, savingsInterest, interestTax, formatMoneyInput,
  compoundGrowth, prepaymentFee, rentCapRate, rentConversion, severancePay, vat,
  percent, areaConvert, koreanAge, daysBetween, addDays, temperatureConvert, dsrLimit, salaryTakeHome,
} = require('./calc.js');

// 원리금균등: 100만 원, 연 12%, 12개월 → 1,000,000 × 0.01 ÷ (1 − 1.01^−12) = 88,848.79 → 88,849원
let s = loanSchedule(1000000, 12, 12, 'equal-payment');
assert.strictEqual(s.rows[0].payment, 88849);
assert.strictEqual(s.rows[0].interest, 10000);
assert.strictEqual(s.rows[11].balance, 0);
// 1억 원, 연 5%, 360개월 → 536,821.62 → 536,822원 (미국 모기지 표준 예시 $100,000·5%·30년 = $536.82와 같은 비율)
assert.strictEqual(loanSchedule(100000000, 5, 360, 'equal-payment').rows[0].payment, 536822);

// 원금균등: 1,200만 원, 연 12%, 12개월 → 이자 = 1% × (1,200 + 1,100 + … + 100)만 원 = 780,000원
s = loanSchedule(12000000, 12, 12, 'equal-principal');
assert.strictEqual(s.totalInterest, 780000);
assert.strictEqual(s.rows[0].payment, 1120000);
assert.strictEqual(s.rows[11].payment, 1010000);
// 나눠떨어지지 않는 원금도 원금 합계가 맞고 잔액 0으로 끝난다
s = loanSchedule(10000001, 4.5, 7, 'equal-principal');
assert.strictEqual(s.rows.reduce((a, r) => a + r.principal, 0), 10000001);
assert.strictEqual(s.rows[6].balance, 0);

// 만기일시: 1,200만 원, 연 6%, 12개월 → 매월 60,000원, 마지막 달 12,060,000원, 총 이자 720,000원
s = loanSchedule(12000000, 6, 12, 'bullet');
assert.strictEqual(s.rows[0].payment, 60000);
assert.strictEqual(s.rows[11].payment, 12060000);
assert.strictEqual(s.totalInterest, 720000);
assert.strictEqual(s.totalPayment, 12720000);

// 0% 금리: 세 방식 모두 이자 0, 잔액 0
for (const method of ['equal-payment', 'equal-principal', 'bullet']) {
  s = loanSchedule(1200000, 0, 12, method);
  assert.strictEqual(s.totalInterest, 0);
  assert.strictEqual(s.totalPayment, 1200000);
  assert.strictEqual(s.rows[11].balance, 0);
}
assert.strictEqual(loanSchedule(1200000, 0, 12, 'equal-payment').rows[0].payment, 100000);
assert.strictEqual(savingsInterest('installment', 100000, 0, 12, true), 0);
assert.strictEqual(savingsInterest('deposit', 1000000, 0, 12, true), 0);

// 적금 단리: 월 10만 원, 12개월, 연 3% → 100,000 × 0.0025 × (12 × 13 ÷ 2) = 19,500원
assert.strictEqual(savingsInterest('installment', 100000, 3, 12, false), 19500);
// 적금 월복리: 월 10만 원, 2개월, 연 12% → 100,000 × (1.01 − 1) + 100,000 × (1.01² − 1) = 1,000 + 2,010 = 3,010원
assert.strictEqual(savingsInterest('installment', 100000, 12, 2, true), 3010);
// 예금 단리: 1,000만 원, 연 3.4%, 12개월 → 340,000원 / 월복리: 100만 원, 연 12%, 2개월 → 1.01² − 1 = 20,100원
assert.strictEqual(savingsInterest('deposit', 10000000, 3.4, 12, false), 340000);
assert.strictEqual(savingsInterest('deposit', 1000000, 12, 2, true), 20100);

// 세금: 이자 340,000원 일반과세 → 소득세 47,600 + 지방소득세 4,760 = 52,360원
assert.strictEqual(interestTax(340000, 'normal'), 52360);
// 10원 미만 절사: 이자 34,567원 → 소득세 4,839.38 → 4,830, 지방소득세 483 → 480, 합계 5,310원
// (합산 세율 15.4%를 한 번에 곱하면 5,323 → 5,320원이 되어 실제 원천징수와 다르다)
assert.strictEqual(interestTax(34567, 'normal'), 5310);
// 세금우대: 소득세 3,111.03 → 3,110, 농어촌특별세 172.835 → 170, 합계 3,280원
assert.strictEqual(interestTax(34567, 'preferential'), 3280);
// 상호금융 5% 분리과세: 소득세 1,728.35 → 1,720, 농어촌특별세(감면 9%의 10%) 311.103 → 310, 합계 2,030원
assert.strictEqual(interestTax(34567, 'preferential-5'), 2030);
// 상호금융 비과세: 소득세 0, 농어촌특별세(감면 14%의 10%) 483.938 → 480원
assert.strictEqual(interestTax(34567, 'preferential-0'), 480);
// 이자 100만 원이면 각각 정확히 9.5%·5.9%·1.4%
assert.strictEqual(interestTax(1000000, 'preferential'), 95000);
assert.strictEqual(interestTax(1000000, 'preferential-5'), 59000);
assert.strictEqual(interestTax(1000000, 'preferential-0'), 14000);
assert.strictEqual(interestTax(34567, 'none'), 0);
// 이자가 아주 작으면 세금 0
assert.strictEqual(interestTax(9, 'normal'), 0);

// 금액 입력칸 쉼표: 끝에 입력하면 커서도 끝
assert.deepStrictEqual(formatMoneyInput('1234567', 7), { value: '1,234,567', caret: 9 });
// 가운데 숫자를 지워도 커서가 같은 숫자 뒤에 남는다: '1,2|34,567'에서 2 삭제 → '1,|34,567' → '134,567', 커서는 1 뒤
assert.deepStrictEqual(formatMoneyInput('1,34,567', 2), { value: '134,567', caret: 1 });
// 숫자가 아닌 글자는 버린다
assert.deepStrictEqual(formatMoneyInput('5천만', 3), { value: '5', caret: 1 });
assert.deepStrictEqual(formatMoneyInput('', 0), { value: '', caret: 0 });

// 복리: 1,000만 원, 연 7%, 10년, 적립 없음 → 10,000,000 × 1.07^10 = 19,671,513.57 → 19,671,514원 (연복리와 같음)
let g = compoundGrowth(10000000, 0, 7, 10);
assert.strictEqual(g.length, 10);
assert.deepStrictEqual(g[9], { year: 10, paid: 10000000, value: 19671514 });
// 월 10만 원 월초 적립, 연 12%, 1년 → 월 수익률 i = 1.12^(1/12) − 1, 100,000 × (1.12 − 1) ÷ i × (1 + i) = 1,276,649.79 → 1,276,650원
assert.deepStrictEqual(compoundGrowth(0, 100000, 12, 1)[0], { year: 1, paid: 1200000, value: 1276650 });
// 수익률 0%면 평가액 = 원금
assert.deepStrictEqual(compoundGrowth(500000, 100000, 0, 2)[1], { year: 2, paid: 2900000, value: 2900000 });

// 중도상환수수료: 1,000만 원, 0.56%, 30년 대출을 1년 만에 상환 → 부과기간 36개월 중 24개월 남음 → 10,000,000 × 0.0056 × 24/36 = 37,333원
assert.strictEqual(prepaymentFee(10000000, 0.56, 360, 12), 37333);
// 대출기간이 3년보다 짧으면 대출기간 기준: 2년 대출, 6개월 경과 → 1% × 18/24 = 75,000원
assert.strictEqual(prepaymentFee(10000000, 1, 24, 6), 75000);
// 3년이 지나면 0원
assert.strictEqual(prepaymentFee(10000000, 1, 360, 36), 0);
assert.strictEqual(prepaymentFee(10000000, 1, 360, 40), 0);

// 전월세 전환 상한: 기준금리 3.25% → 5.25%, 기준금리가 높아도 10%를 넘지 않음
assert.strictEqual(rentCapRate(3.25), 5.25);
assert.strictEqual(rentCapRate(9), 10);
// 보증금 1억 원을 5.25%로 월세 전환 → 100,000,000 × 0.0525 ÷ 12 = 437,500원, 거꾸로도 1억 원
assert.strictEqual(rentConversion('to-rent', 100000000, 5.25), 437500);
assert.strictEqual(rentConversion('to-deposit', 437500, 5.25), 100000000);

// 퇴직금: 2020-01-01 입사, 2025-01-01 퇴직(재직 1,827일), 3개월(2024-10-01~12-31, 92일) 임금 900만 원
// 1일 평균임금 9,000,000 ÷ 92 = 97,826.09원, 퇴직금 = 97,826.09 × 30 × 1,827 ÷ 365 = 14,689,994원
let sv = severancePay('2020-01-01', '2025-01-01', 9000000, 0, 0);
assert.strictEqual(sv.serviceDays, 1827);
assert.strictEqual(sv.periodDays, 92);
assert.strictEqual(sv.pay, 14689994);
// 상여금·연차수당은 3/12만 더한다: 상여금 400만 + 연차수당 40만 → 110만 원 추가 → (9,000,000 + 1,100,000) ÷ 92
assert.strictEqual(severancePay('2020-01-01', '2025-01-01', 9000000, 4000000, 400000).dailyWage, 10100000 / 92);
// 5월 31일 퇴직이면 3개월 전은 2월 28일(2월에 31일이 없음) → 2/28~5/30, 92일
assert.strictEqual(severancePay('2024-03-02', '2025-05-31', 9000000, 0, 0).periodDays, 92);
// 재직 1년 미만(364일)이면 0원
assert.strictEqual(severancePay('2025-01-01', '2025-12-31', 9000000, 0, 0).pay, 0);

// 부가세: 공급가액 100만 원 → 부가세 10만 원, 합계 110만 원
assert.deepStrictEqual(vat('supply', 1000000), { supply: 1000000, tax: 100000, total: 1100000 });
// 합계 10,000원 → 공급가액 9,091원(9,090.9 올림), 부가세 909원. 공급가액 9,091원으로 다시 계산해도 부가세 909원
assert.deepStrictEqual(vat('total', 10000), { supply: 9091, tax: 909, total: 10000 });
assert.deepStrictEqual(vat('supply', 9091), { supply: 9091, tax: 909, total: 10000 });

// 퍼센트: 200의 50% = 100, 200은 50의 400%, 200 → 50은 75% 감소
assert.deepStrictEqual(percent(200, 50), { of: 100, ratio: 400, change: -75 });
assert.strictEqual(percent(80, 100).change, 25);
assert.strictEqual(percent(0, 10).change, Infinity); // 0에서의 증감률은 계산할 수 없음

// 평 ↔ ㎡: 121평 = 400㎡, 전용 84㎡ = 25.41평, 1평 ≈ 3.3058㎡
assert.strictEqual(areaConvert('to-m2', 121), 400);
assert.strictEqual(areaConvert('to-pyeong', 84), 25.41);
assert.strictEqual(Math.round(areaConvert('to-m2', 1) * 10000) / 10000, 3.3058);

// 나이: 2000-05-10생, 2026-12-10 기준 만 26세·연 26세·세는 27세. 생일 전날이면 만 나이 한 살 적음
assert.deepStrictEqual(koreanAge('2000-05-10', '2026-12-10'), { age: 26, yearAge: 26, countingAge: 27 });
assert.strictEqual(koreanAge('2000-12-11', '2026-12-10').age, 25);
assert.strictEqual(koreanAge('2000-12-10', '2026-12-10').age, 26);
// 2004-02-29생: 평년 2월 28일에는 아직 만 0세, 3월 1일에 만 1세
assert.strictEqual(koreanAge('2004-02-29', '2005-02-28').age, 0);
assert.strictEqual(koreanAge('2004-02-29', '2005-03-01').age, 1);

// 날짜: 2026-01-01 → 2026-12-31은 364일, 윤년 2024-02-28 → 03-01은 2일
assert.strictEqual(daysBetween('2026-01-01', '2026-12-31'), 364);
assert.strictEqual(daysBetween('2024-02-28', '2024-03-01'), 2);
assert.strictEqual(daysBetween('2026-12-10', '2026-12-01'), -9);
// 2026-12-10에서 100일 후는 2027-03-20, 시작일을 1일째로 세면 100일째는 2027-03-19
assert.strictEqual(addDays('2026-12-10', 100), '2027-03-20');
assert.strictEqual(addDays('2026-12-10', 99), '2027-03-19');
assert.strictEqual(addDays('2027-03-01', -1), '2027-02-28');

// 온도: 25℃ = 77℉ = 298.15K, 100℉ ≈ 37.78℃, 두 눈금이 만나는 -40, 절대영도 0K = -273.15℃
assert.strictEqual(temperatureConvert('c', 25).f, 77);
assert.strictEqual(Math.round(temperatureConvert('c', 25).k * 100) / 100, 298.15);
assert.strictEqual(Math.round(temperatureConvert('f', 100).c * 100) / 100, 37.78);
assert.strictEqual(temperatureConvert('f', -40).c, -40);
assert.strictEqual(Math.round(temperatureConvert('k', 0).c * 100) / 100, -273.15);

// DSR 한도: 연소득 6,000만 원, 기존 부채 0, DSR 40%, 금리 0%, 120개월 → 연 2,400만 / 월 200만 / 최대 2.4억 원
let dr = dsrLimit(60000000, 0, 40, 0, 120);
assert.strictEqual(dr.maxAnnualDebt, 24000000);
assert.strictEqual(dr.maxMonthly, 2000000);
assert.strictEqual(dr.maxLoan, 240000000);
assert.strictEqual(dr.currentDsr, 0);
// 원리금균등 상환액 역산 검산: 월 200만 원, 연 5%, 360개월 기준 첫 달 납입액이 200만 원 ±5원 이내
dr = dsrLimit(60000000, 0, 40, 5, 360);
assert.ok(Math.abs(loanSchedule(dr.maxLoan, 5, 360, 'equal-payment').rows[0].payment - 2000000) <= 5);
// 경계값: 기존 연 상환액이 이미 한도(40%)를 초과(50%)한 경우 추가 한도는 0원
dr = dsrLimit(50000000, 25000000, 40, 4.5, 360);
assert.strictEqual(dr.maxLoan, 0);
assert.strictEqual(dr.maxMonthly, 0);
assert.strictEqual(dr.currentDsr, 50);

// 2026년 연봉 실수령액: 연봉 6,000만 원, 비과세 월 20만 원 → 월 과세 480만 원
// 국민연금 480만×4.75%=228,000 / 건보 480만×3.595%=172,560 / 장기요양 floor10(172560×0.1314)=22,670 / 고용 480만×0.9%=43,200
let sal = salaryTakeHome(60000000, 200000, 1);
assert.strictEqual(sal.monthlyGross, 5000000);
assert.strictEqual(sal.pension, 228000);
assert.strictEqual(sal.health, 172560);
assert.strictEqual(sal.care, 22670);
assert.strictEqual(sal.emp, 43200);
assert.strictEqual(sal.netMonthly + sal.totalDeduct, sal.monthlyGross);
assert.ok(sal.netMonthly > 4000000 && sal.netMonthly < 4500000);
// 경계값: 연봉 0원이면 공제 0, 실수령 0 / 비과세 초과·NaN 부양가족 방어
assert.strictEqual(salaryTakeHome(0, 200000, 1).netMonthly, 0);
assert.strictEqual(salaryTakeHome(0, 200000, 1).totalDeduct, 0);
assert.strictEqual(salaryTakeHome(36000000, 5000000, 1).totalDeduct, 0);
assert.ok(Number.isFinite(salaryTakeHome(50000000, 200000, NaN).netMonthly));

console.log('모든 테스트 통과');
