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

// 복리 투자: 처음 원금에 매월 초 적립. 연 수익률 r을 같은 효과의 월 수익률 (1 + r)^(1/12) − 1로 바꿔 매달 불린다.
// 적립이 없으면 연복리와 정확히 같다. 결과는 연도별 { year, paid(누적 원금), value(평가액, 원 단위 반올림) }
function compoundGrowth(initial, monthly, annualRatePct, years) {
  const i = Math.pow(1 + annualRatePct / 100, 1 / 12) - 1;
  const rows = [];
  let value = initial;
  for (let m = 1; m <= years * 12; m++) {
    value = (value + monthly) * (1 + i);
    if (m % 12 === 0) rows.push({ year: m / 12, paid: initial + monthly * m, value: Math.round(value) });
  }
  return rows;
}

// 중도상환수수료 = 상환금액 × 수수료율 × 남은 부과기간 ÷ 부과기간 (원 단위 반올림).
// 부과기간은 대출기간과 3년(36개월) 중 짧은 쪽이고, 그 기간이 지나면 0원이다. 실제로는 은행이 날짜 수로 계산한다.
function prepaymentFee(amount, feeRatePct, loanMonths, elapsedMonths) {
  const period = Math.min(loanMonths, 36);
  const remaining = Math.max(period - elapsedMonths, 0);
  return Math.round(amount * feeRatePct / 100 * remaining / period);
}

// 주택 전월세 전환 법정 상한(주택임대차보호법 제7조의2, 시행령 제9조): 연 10%와 기준금리 + 연 2% 중 낮은 쪽
function rentCapRate(baseRatePct) {
  return Math.min(10, Math.round((baseRatePct + 2) * 100) / 100);
}

// 전월세 전환. 'to-rent': 보증금(amount) → 월세 = 금액 × 전환율 ÷ 12. 'to-deposit': 월세(amount) → 보증금 = 월세 × 12 ÷ 전환율
function rentConversion(direction, amount, ratePct) {
  return Math.round(direction === 'to-rent' ? amount * ratePct / 100 / 12 : amount * 12 / (ratePct / 100));
}

// 퇴직금(근로자퇴직급여 보장법 제8조). 날짜는 'YYYY-MM-DD', 퇴직일은 마지막 근무일의 다음 날.
// 1일 평균임금 = (퇴직 전 3개월 임금 + 연간 상여금 × 3/12 + 연차수당 × 3/12) ÷ 그 3개월의 총일수
// 퇴직금 = 1일 평균임금 × 30 × 재직일수 ÷ 365 (원 단위 반올림). 재직 1년 미만이면 0원.
function severancePay(startDate, endDate, wages3m, annualBonus, annualLeavePay) {
  const ymd = (s) => [Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10))];
  const [y, m, d] = ymd(endDate);
  const end = Date.UTC(y, m, d);
  const serviceDays = Math.round((end - Date.UTC(...ymd(startDate))) / 86400000);
  // 3개월 전 같은 날. 그 달에 그 날이 없으면 말일(예: 5월 31일 → 2월 28일)
  const from = Date.UTC(y, m - 3, Math.min(d, new Date(Date.UTC(y, m - 2, 0)).getUTCDate()));
  const periodDays = Math.round((end - from) / 86400000);
  const dailyWage = (wages3m + (annualBonus + annualLeavePay) * 3 / 12) / periodDays;
  const pay = serviceDays < 365 ? 0 : Math.round(dailyWage * 30 * serviceDays / 365);
  return { serviceDays, periodDays, dailyWage, pay };
}

// 부가가치세 10%. 'supply'(공급가액 입력): 부가세는 공급가액의 10%에서 원 미만 버림.
// 'total'(합계 입력): 공급가액 = 합계 × 10/11 올림, 부가세 = 나머지 (공급가액으로 다시 계산해도 같은 부가세가 나온다)
function vat(mode, amount) {
  if (mode === 'supply') {
    const tax = Math.floor(amount / 10);
    return { supply: amount, tax, total: amount + tax };
  }
  const supply = Math.ceil(amount * 10 / 11);
  return { supply, tax: amount - supply, total: amount };
}

// 퍼센트: A의 B%, A가 B의 몇 %인지, A에서 B로 바뀐 증감률(%). 0으로 나누면 Infinity·NaN이 나온다
function percent(a, b) {
  return { of: a * b / 100, ratio: a / b * 100, change: (b - a) / a * 100 };
}

// 평 ↔ ㎡. 1평 = 사방 6자(1자 = 10/33m) = 400/121㎡ ≈ 3.3058㎡. direction: 'to-m2' | 'to-pyeong'
function areaConvert(direction, value) {
  return direction === 'to-m2' ? value * 400 / 121 : value * 121 / 400;
}

// 만 나이(민법 제158조: 생일이 지나야 한 살 더함), 연 나이(기준 연도 - 출생 연도), 세는 나이(연 나이 + 1).
// 날짜는 'YYYY-MM-DD'. 2월 29일생은 평년에 3월 1일부터 한 살 더한다(2월 28일 < 2월 29일로 비교되므로 따로 처리하지 않음)
function koreanAge(birth, ref) {
  const [by, bm, bd] = birth.split('-').map(Number);
  const [ry, rm, rd] = ref.split('-').map(Number);
  const yearAge = ry - by;
  const age = yearAge - (rm < bm || (rm === bm && rd < bd) ? 1 : 0);
  return { age, yearAge, countingAge: yearAge + 1 };
}

// 두 날짜 사이 일수(끝 - 시작). 'YYYY-MM-DD'는 UTC로 읽히므로 서머타임 영향이 없다
function daysBetween(start, end) {
  return (Date.parse(end) - Date.parse(start)) / 86400000;
}

// 날짜에 n일 더하기(음수면 빼기). 'YYYY-MM-DD'로 돌려준다
function addDays(date, n) {
  return new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
}

// 온도 변환. unit: 'c'(섭씨) | 'f'(화씨) | 'k'(켈빈). 섭씨를 거쳐 계산: F = C × 9/5 + 32, K = C + 273.15
function temperatureConvert(unit, value) {
  const c = unit === 'f' ? (value - 32) * 5 / 9 : unit === 'k' ? value - 273.15 : value;
  return { c, f: c * 9 / 5 + 32, k: c + 273.15 };
}

// DSR(총부채원리금상환비율) 기준 추가 대출 가능 한도 (원리금균등 기준, 원 단위 반올림).
// 추가 가능 월 원리금 = (연소득 × DSR 한도% − 기존 대출 연 원리금 상환액) ÷ 12
function dsrLimit(annualIncome, existingAnnualDebt, dsrLimitPct, annualRatePct, months) {
  const maxAnnualDebt = annualIncome * (dsrLimitPct / 100);
  const availAnnual = Math.max(0, maxAnnualDebt - existingAnnualDebt);
  const availMonthly = availAnnual / 12;
  const r = annualRatePct / 100 / 12;
  const maxLoan = availMonthly <= 0 || months <= 0 ? 0
    : Math.round(r === 0 ? availMonthly * months : availMonthly * (1 - Math.pow(1 + r, -months)) / r);
  const currentDsr = annualIncome > 0 ? existingAnnualDebt / annualIncome * 100 : Infinity;
  return { maxLoan, maxMonthly: Math.round(availMonthly), maxAnnualDebt: Math.round(maxAnnualDebt), currentDsr };
}

// 2026년 4대보험·근로소득세 추정 기반 월 예상 실수령액 (원 단위, 10원 미만 절사).
// 요율(2026년 근로자 부담): 국민연금 4.75%, 건강보험 3.595%, 장기요양보험(건강보험료×13.14%), 고용보험 0.9%.
function salaryTakeHome(annualSalary, nonTaxableMonthly = 200000, dependents = 1) {
  const floor10 = (x) => Math.floor(x / 10) * 10;
  const grossAnnual = Number.isFinite(annualSalary) ? Math.max(0, annualSalary) : 0;
  const monthlyGross = grossAnnual / 12;
  const nonTax = Number.isFinite(nonTaxableMonthly) ? Math.max(0, Math.min(monthlyGross, nonTaxableMonthly)) : 0;
  const deps = Number.isFinite(dependents) ? Math.max(1, Math.floor(dependents)) : 1;
  const taxableMonthly = Math.max(0, monthlyGross - nonTax);

  const pension = floor10(taxableMonthly * 0.0475);
  const health = floor10(taxableMonthly * 0.03595);
  const care = floor10(health * 0.1314);
  const emp = floor10(taxableMonthly * 0.009);

  const x = taxableMonthly * 12;
  const earnedDed = x <= 5000000 ? x * 0.7
    : x <= 15000000 ? 3500000 + (x - 5000000) * 0.4
    : x <= 45000000 ? 7500000 + (x - 15000000) * 0.15
    : x <= 100000000 ? 12000000 + (x - 45000000) * 0.05
    : 14750000 + (x - 100000000) * 0.02;

  const base = Math.max(0, x - earnedDed - 1500000 * deps - pension * 12);
  const calcTax = base <= 14000000 ? base * 0.06
    : base <= 50000000 ? base * 0.15 - 1260000
    : base <= 88000000 ? base * 0.24 - 5760000
    : base <= 150000000 ? base * 0.35 - 15440000
    : base <= 300000000 ? base * 0.38 - 19940000
    : base <= 500000000 ? base * 0.40 - 25940000
    : base <= 1000000000 ? base * 0.42 - 35940000
    : base * 0.45 - 65940000;

  const rawCred = calcTax <= 1300000 ? calcTax * 0.55 : 715000 + (calcTax - 1300000) * 0.30;
  const credCap = x <= 33000000 ? 740000 : x <= 70000000 ? 660000 : 500000;
  const annualTax = Math.max(0, calcTax - Math.min(rawCred, credCap) - 130000);
  const incomeTax = floor10(annualTax / 12);
  const localTax = floor10(incomeTax * 0.1);

  const totalDeduct = pension + health + care + emp + incomeTax + localTax;
  return {
    monthlyGross: Math.round(monthlyGross),
    netMonthly: Math.round(monthlyGross) - totalDeduct,
    totalDeduct,
    pension,
    health,
    care,
    emp,
    incomeTax,
    localTax,
  };
}

if (typeof module !== 'undefined') module.exports = {
  loanSchedule, savingsInterest, interestTax, formatMoneyInput,
  compoundGrowth, prepaymentFee, rentCapRate, rentConversion, severancePay, vat,
  percent, areaConvert, koreanAge, daysBetween, addDays, temperatureConvert, dsrLimit, salaryTakeHome,
};
