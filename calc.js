// 대출·예적금 계산 함수 (DOM 없음, 브라우저와 node 공용)

// 상환 일정표. method: 'equal-payment'(원리금균등) | 'equal-principal'(원금균등) | 'bullet'(만기일시)
// 월이율 = 연이율 ÷ 12, 월 이자는 원 단위 반올림, 마지막 달에 남은 원금을 모두 갚아 잔액을 0으로 맞춘다.
function loanSchedule(principal, annualRatePct, months, method) {
  const r = annualRatePct / 100 / 12;
  const payment = Math.round(r === 0 ? principal / months : principal * r / (1 - Math.pow(1 + r, -months)));
  const rows = [];
  let balance = principal;
  let totalInterest = 0;
  for (let m = 1; m <= months; m++) {
    const interest = Math.round(balance * r);
    let paid;
    if (m === months) paid = balance;
    else if (method === 'equal-payment') paid = payment - interest;
    else if (method === 'equal-principal') paid = Math.floor(principal / months);
    else paid = 0; // bullet: 이자만 내다가 만기에 원금 상환
    balance -= paid;
    totalInterest += interest;
    rows.push({ month: m, payment: paid + interest, principal: paid, interest, balance });
  }
  return { rows, totalInterest, totalPayment: principal + totalInterest };
}

// 세전 이자(원 단위 반올림). kind: 'deposit'(예금, amount = 예치금) | 'installment'(적금, amount = 월 납입액)
// 적금은 매월 초 납입 기준: k번째 납입분은 (months - k + 1)개월 동안 이자가 붙는다.
function savingsInterest(kind, amount, annualRatePct, months, compound) {
  const i = annualRatePct / 100 / 12;
  let interest;
  if (kind === 'deposit') interest = compound ? amount * (Math.pow(1 + i, months) - 1) : amount * i * months;
  else if (!compound || i === 0) interest = amount * i * months * (months + 1) / 2;
  else interest = amount * ((1 + i) * (Math.pow(1 + i, months) - 1) / i - months);
  return Math.round(interest);
}

// 이자 세금. type: 'normal'(15.4%) | 'preferential'(9.5%) | 'preferential-5'(5.9%) | 'preferential-0'(1.4%) | 'none'(비과세)
// 세목별로 10원 미만 절사(국고금 관리법 제47조). 정수를 먼저 곱한 뒤 나눠 부동소수 오차를 피한다.
function interestTax(interest, type) {
  const floor10 = (x) => Math.floor(x / 10) * 10;
  if (type === 'normal') { // 소득세 14% + 지방소득세(소득세의 10%)
    const incomeTax = floor10(interest * 14 / 100);
    return incomeTax + floor10(incomeTax / 10);
  }
  // 상호금융 저율과세: 소득세 9%·5%·0% + 농어촌특별세(감면받은 소득세 14% − 소득세율의 10%)
  const rate = { 'preferential': 9, 'preferential-5': 5, 'preferential-0': 0 }[type];
  if (rate !== undefined) return floor10(interest * rate / 100) + floor10(interest * (14 - rate) / 1000);
  return 0;
}

// 금액 입력칸 표시: 숫자만 남겨 천 단위 쉼표를 붙이고, 커서 앞의 숫자 개수가 그대로 유지되도록 커서 위치를 돌려준다.
function formatMoneyInput(text, caret) {
  const value = text.replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  let left = text.slice(0, caret).replace(/\D/g, '').length;
  let pos = 0;
  while (left > 0) { if (value[pos] !== ',') left--; pos++; }
  return { value, caret: pos };
}

if (typeof module !== 'undefined') module.exports = { loanSchedule, savingsInterest, interestTax, formatMoneyInput };
