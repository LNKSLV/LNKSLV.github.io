// 계산기 페이지 공용 화면 처리. calc.js 다음, 각 페이지 스크립트 앞에 불러온다.
const won = (n) => n.toLocaleString('ko-KR') + '원';
const moneyValue = (el) => Number(el.value.replace(/\D/g, ''));
// 숫자를 소수 d자리까지 쉼표 붙여 보여 준다. 0으로 나눈 값 등은 '계산할 수 없음'
const num = (n, d = 2) => Number.isFinite(n) ? n.toLocaleString('ko-KR', { maximumFractionDigits: d }) : '계산할 수 없음';

// 금액 칸(class="money")에 입력하는 동안 천 단위 쉼표를 붙인다
if (typeof document !== 'undefined') document.querySelectorAll('input.money').forEach((el) => el.addEventListener('input', () => {
  const r = formatMoneyInput(el.value, el.selectionStart);
  el.value = r.value;
  el.setSelectionRange(r.caret, r.caret);
}));

// build.js가 node에서 페이지 계산을 미리 돌려 볼 때 쓴다
if (typeof module !== 'undefined') module.exports = { won, moneyValue, num };
