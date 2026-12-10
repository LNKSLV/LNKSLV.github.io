// 날짜 계산기 설정. 페이지는 node build.js가 dday.html로 만든다
module.exports = {
  slug: 'dday',
  category: '생활',
  name: '날짜 계산기',
  title: '날짜 계산기 (D-day·두 날짜 사이 일수·100일 계산)',
  description: '두 날짜 사이가 며칠인지, D-day가 언제인지, 시작일로부터 100일 뒤와 100일째 기념일이 언제인지 한 번에 계산합니다.',
  intro: '시작일과 종료일 사이의 일수와 D-day, 시작일로부터 며칠 뒤의 날짜를 계산합니다. 시작일은 처음에 오늘, 종료일은 내년 1월 1일로 채워집니다.',
  summary: '두 날짜 사이 일수와 D-day, 100일 뒤 날짜와 100일째 기념일을 계산합니다.',
  updated: '2026-12-10',
  fields: [
    { id: 'start', label: '시작일 (처음에는 오늘)', type: 'date', value: '' },
    { id: 'end', label: '종료일 (목표일)', type: 'date', value: '' },
    { id: 'days', label: '더할 일수', type: 'number', min: '1', max: '36500', step: '1', value: '100' },
  ],
  results: [
    ['between', '두 날짜 사이'],
    ['dday', 'D-day (시작일 기준)'],
    ['after', '시작일에서 더할 일수만큼 뒤'],
    ['nth', '시작일을 1일째로 셀 때 그 일수째'],
  ],
  note: '날짜만 따지고 시각은 따지지 않습니다. 날짜는 요일과 함께 보여 줍니다.',
  compute: (f) => {
    const today = new Date().toLocaleDateString('sv-SE'); // 이 컴퓨터 날짜로 YYYY-MM-DD
    if (!f.start.value) f.start.value = today;
    if (!f.end.value) f.end.value = (Number(today.slice(0, 4)) + 1) + '-01-01';
    const show = (d) => new Date(d).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' });
    const d = daysBetween(f.start.value, f.end.value);
    const n = Number(f.days.value);
    return {
      between: d >= 0 ? `${num(d, 0)}일 (시작일 포함 ${num(d + 1, 0)}일)` : `${num(-d, 0)}일 (종료일이 시작일보다 앞)`,
      dday: d > 0 ? `D-${num(d, 0)}` : d === 0 ? 'D-Day' : `D+${num(-d, 0)}`,
      after: show(addDays(f.start.value, n)),
      nth: show(addDays(f.start.value, n - 1)),
    };
  },
  article: `
    <h2>날짜 계산 방법</h2>

    <h3>두 날짜 사이 일수와 D-day</h3>
    <p>두 날짜 사이 일수는 종료일에서 시작일을 뺀 날 수입니다. 오늘이 12월 10일이고 목표일이 12월 25일이면 15일 남았으니 D-15이고, 목표일 당일이 D-Day, 그다음 날부터는 D+1, D+2로 셉니다. 시험, 전역, 출산 예정일처럼 남은 날을 셀 때 씁니다.</p>

    <h3>기념일은 시작일을 1일째로</h3>
    <p>연애 100일이나 아기 백일처럼 기념일을 셀 때는 시작한 날을 1일째로 칩니다. 그래서 100일째 되는 날은 시작일에서 99일 뒤입니다. 2026년 12월 10일에 시작했다면 100일 뒤는 2027년 3월 20일이지만, 100일째 기념일은 하루 앞선 3월 19일입니다. 이 계산기는 두 날짜를 함께 보여 주므로 쓰임에 맞는 값을 고르면 됩니다.</p>

    <h3>법에서 기간을 셀 때</h3>
    <p>민법은 기간을 일·주·월·연으로 정했을 때 첫날을 빼고 다음 날부터 센다고 정합니다(초일 불산입). 예를 들어 계약일로부터 7일 이내라면 계약 다음 날을 1일째로 셉니다. 다만 나이는 태어난 날을 넣어 세고, 기간이 오전 0시부터 시작하는 경우에도 첫날을 넣습니다. 계약 해지나 청약 철회처럼 기한이 중요한 일은 해당 법령이나 약관의 기준을 꼭 확인하세요.</p>
  `,
};
