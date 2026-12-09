// 계산기 페이지 공용 화면 처리. calc.js 다음, 각 페이지 스크립트 앞에 불러온다.
const won = (n) => n.toLocaleString('ko-KR') + '원';
const moneyValue = (el) => Number(el.value.replace(/\D/g, ''));

// 금액 칸(class="money")에 입력하는 동안 천 단위 쉼표를 붙인다
document.querySelectorAll('input.money').forEach((el) => el.addEventListener('input', () => {
  const r = formatMoneyInput(el.value, el.selectionStart);
  el.value = r.value;
  el.setSelectionRange(r.caret, r.caret);
}));
