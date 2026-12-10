// 계산기 페이지 생성기: calculators/*.js 설정으로 페이지를 만들고, 첫 페이지 목록과 sitemap.xml을 다시 쓴다. 실행: node build.js
const fs = require('fs');
const calc = require('./calc.js');
const ui = require('./ui.js');

const SITE = 'https://lnkslv.github.io/';
const CATEGORIES = ['금융', '부동산', '직장·세금', '생활'];

// 생성기 이전에 손으로 만든 계산기. 페이지는 그대로 두고 목록·사이트맵에만 쓴다
const handmade = [
  { slug: 'loan', category: '금융', name: '대출 이자 계산기', summary: '원리금균등·원금균등·만기일시 상환방식별 월 납입금, 총 이자, 총 상환액과 월별 상환 일정표를 보여 줍니다.', updated: '2026-12-10' },
  { slug: 'savings', category: '금융', name: '예금·적금 이자 계산기', summary: '단리·월복리 이자와 일반과세·세금우대·비과세에 따른 세금, 세후 수령액을 계산합니다.', updated: '2026-12-10' },
  { slug: 'compound', category: '금융', name: '복리 계산기', summary: '처음 원금과 매월 적립액이 연 수익률에 따라 몇 년 뒤 얼마가 되는지 연도별 평가액으로 보여 줍니다.', updated: '2026-12-10' },
  { slug: 'prepayment', category: '금융', name: '중도상환수수료 계산기', summary: '대출을 만기 전에 갚을 때 내는 수수료를 상환금액, 수수료율, 경과기간으로 계산합니다.', updated: '2026-12-10' },
  { slug: 'rent', category: '부동산', name: '전월세 전환 계산기', summary: '보증금을 월세로, 월세를 보증금으로 바꾼 금액과 주택임대차보호법의 전환율 상한을 계산합니다.', updated: '2026-12-10' },
  { slug: 'severance', category: '직장·세금', name: '퇴직금 계산기', summary: '입사일, 퇴직일, 퇴직 전 3개월 임금으로 1일 평균임금과 예상 퇴직금(세전)을 계산합니다.', updated: '2026-12-10' },
  { slug: 'vat', category: '직장·세금', name: '부가세 계산기', summary: '공급가액에 부가세 10%를 더하거나, 부가세 포함 금액을 공급가액과 부가세로 나눕니다.', updated: '2026-12-10' },
];
const infoPages = [
  { slug: 'about', updated: '2026-12-10' },
  { slug: 'privacy', updated: '2026-12-10' },
  { slug: 'contact', updated: '2026-12-10' },
];

const specs = fs.readdirSync('calculators').filter((f) => f.endsWith('.js')).sort()
  .map((f) => ({ file: f, ...require('./calculators/' + f) }));

// 설정이 빠지거나 계산이 깨지면 페이지를 쓰기 전에 멈춘다
Object.assign(global, calc, ui);
const slugs = new Set(handmade.map((p) => p.slug).concat(infoPages.map((p) => p.slug), 'index'));
for (const s of specs) {
  const fail = (msg) => { throw new Error(`calculators/${s.file}: ${msg}`); };
  for (const key of ['slug', 'category', 'name', 'title', 'description', 'intro', 'summary', 'fields', 'results', 'compute', 'article', 'updated']) {
    if (s[key] === undefined) fail(`${key}가 없습니다`);
  }
  if (!/^[a-z0-9-]+$/.test(s.slug)) fail('slug는 영문 소문자, 숫자, -만 씁니다');
  if (slugs.has(s.slug)) fail(`slug ${s.slug}가 다른 페이지와 겹칩니다`);
  slugs.add(s.slug);
  if (!CATEGORIES.includes(s.category)) fail(`category는 ${CATEGORIES.join(', ')} 중 하나입니다`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.updated)) fail('updated는 YYYY-MM-DD입니다');
  const form = Object.fromEntries(s.fields.map((f) => [f.id, { value: f.value }]));
  const out = s.compute(form);
  const ids = s.results.map(([id]) => id);
  for (const id of ids) if (!(id in out)) fail(`기본값 계산 결과에 ${id}가 없습니다`);
  for (const [id, text] of Object.entries(out)) {
    if (id !== 'note' && !ids.includes(id)) fail(`결과 ${id}가 results에 없습니다`);
    if (/NaN|undefined|Infinity/.test(text)) fail(`기본값 계산 결과 ${id}가 "${text}"입니다`);
  }
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function field(f) {
  if (f.type === 'radio') {
    const options = f.options.map(([value, label]) =>
      `      <label><input type="radio" name="${f.id}" value="${esc(value)}"${value === f.value ? ' checked' : ''}> ${label}</label>`);
    return `    <fieldset>\n      <legend>${f.label}</legend>\n${options.join('\n')}\n    </fieldset>`;
  }
  const attrs = f.type === 'money'
    ? 'class="money" type="text" inputmode="numeric" pattern="0|[1-9][0-9]{0,2}(,[0-9]{3}){0,4}" title="금액을 숫자로 입력하세요"'
    : `type="${f.type}"` + ['min', 'max', 'step'].filter((k) => k in f).map((k) => ` ${k}="${f[k]}"`).join('');
  return `    <div>\n      <label for="${f.id}">${f.label}</label>\n      <input id="${f.id}" name="${f.id}" ${attrs} value="${esc(f.value)}" required>\n    </div>`;
}

function page(s) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${s.title} | 생활 금융 계산기</title>
<meta name="description" content="${esc(s.description)}">
<link rel="canonical" href="${SITE}${s.slug}.html">
<link rel="stylesheet" href="style.css">
</head>
<body>
<!-- 이 파일은 node build.js가 calculators/${s.file}로 만든다. 직접 고치지 말 것 -->
<a class="skip" href="#main">본문 바로가기</a>
<header class="site-header">
  <a class="logo" href="index.html">생활 금융 계산기</a>
  <nav aria-label="주요 메뉴">
    <a href="loan.html">대출 이자</a>
    <a href="savings.html">예금·적금</a>
    <a href="index.html#list">전체 계산기</a>
  </nav>
</header>

<main id="main">
  <h1>${s.name}</h1>
  <p>${s.intro}</p>

  <form id="calc-form">
${s.fields.map(field).join('\n')}
    <button type="submit">계산하기</button>
  </form>

  <section aria-labelledby="result-title">
    <h2 id="result-title">계산 결과</h2>
    <dl class="summary" aria-live="polite">
${s.results.map(([id, label]) => `      <dt>${label}</dt><dd id="${id}">-</dd>`).join('\n')}
    </dl>
    <p class="note" id="note">${s.note || ''}</p>
  </section>

${s.article.trim().split('\n').map((line) => '  ' + line.trim()).join('\n')}
</main>

<footer class="site-footer">
  <p>계산 결과는 참고용이며, 실제 금액은 금융기관의 계산 방식에 따라 다를 수 있습니다.</p>
  <nav aria-label="사이트 정보">
    <a href="about.html">사이트 소개</a>
    <a href="privacy.html">개인정보처리방침</a>
    <a href="contact.html">문의</a>
  </nav>
</footer>

<script src="calc.js"></script>
<script src="ui.js"></script>
<script>
  const form = document.getElementById('calc-form');
  const compute = ${s.compute.toString()};

  function render() {
    for (const [id, text] of Object.entries(compute(form.elements))) document.getElementById(id).textContent = text;
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); render(); });
  render(); // 기본값으로 예시 결과를 먼저 보여 준다
</script>
</body>
</html>
`;
}

for (const s of specs) fs.writeFileSync(`${s.slug}.html`, page(s));

// 첫 페이지 계산기 목록: 분야별로 손으로 만든 것 다음에 생성한 것
const all = handmade.concat(specs);
const list = CATEGORIES.filter((c) => all.some((p) => p.category === c)).map((c) => {
  const cards = all.filter((p) => p.category === c).map((p) =>
    `    <li>\n      <h4><a href="${p.slug}.html">${p.name}</a></h4>\n      <p>${p.summary}</p>\n    </li>`);
  return `  <h3>${c}</h3>\n  <ul class="cards">\n${cards.join('\n')}\n  </ul>`;
}).join('\n');
const START = '<!-- 계산기 목록 시작: node build.js가 만든다 -->';
const END = '<!-- 계산기 목록 끝 -->';
const index = fs.readFileSync('index.html', 'utf8');
const a = index.indexOf(START);
const b = index.indexOf(END);
if (a < 0 || b < a) throw new Error('index.html에 계산기 목록 표시(주석)가 없습니다');
fs.writeFileSync('index.html', index.slice(0, a + START.length) + '\n' + list + '\n  ' + index.slice(b));

// 사이트맵: 첫 페이지의 날짜는 가장 최근에 바뀐 계산기 날짜
const pages = all.concat(infoPages);
const latest = pages.map((p) => p.updated).sort().pop();
const urls = [{ loc: SITE, updated: latest }].concat(pages.map((p) => ({ loc: `${SITE}${p.slug}.html`, updated: p.updated })));
fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${u.updated}</lastmod></url>`).join('\n')}
</urlset>
`);

console.log(`계산기 ${specs.length}개 페이지 생성, 목록 ${all.length}개, 사이트맵 ${urls.length}개 주소`);
