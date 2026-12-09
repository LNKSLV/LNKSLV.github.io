// calc.js 계산 검증. 실행: node test.js
const assert = require('assert');
const { loanSchedule, savingsInterest, interestTax, formatMoneyInput } = require('./calc.js');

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

console.log('모든 테스트 통과');
