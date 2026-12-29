'use strict';
const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const make = (tag, cls, content) => {
  const item = document.createElement(tag);
  if (cls) item.className = cls;
  if (content) item.textContent = content;
  return item;
};
const header = one('#cabecalho');
const menu = one('#navegacao');
const toggle = one('.toggle');
const navLinks = all('#navegacao a, .contact');
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  menu.classList.toggle('open', open);
}
toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
document.addEventListener('click', event => {
  if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setMenu(false);
});
function updateNav(){
  const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
  const cutoff = header.offsetHeight + Math.min(140, window.innerHeight * .2);
  const current = bottom ? navLinks.at(-1) : navLinks.filter(link => one(link.hash).getBoundingClientRect().top <= cutoff).pop() || navLinks[0];
  navLinks.forEach(link => {
    if (link === current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateNav, {passive:true});
window.addEventListener('resize', updateNav);
window.addEventListener('load', updateNav);

function setPath(name){
  for (const button of all('[data-panel]')) {
    const active = name === button.dataset.panel;
    button.setAttribute('aria-pressed', String(active));
    document.getElementById(button.dataset.panel).hidden = !active;
  }
}
all('[data-tab],[data-panel]').forEach(button => button.addEventListener('click', () => {
  setPath(button.dataset.tab || button.dataset.panel);
}));

const showProjects = one('#mais-projetos');
const projectList = one('#lista-projetos');
let activeProjects = true;
let expanded = false;
function renderProjects() {
  const filtered = projetos.filter(proj => !proj.fim === activeProjects);
  projectList.replaceChildren();
  for (const proj of filtered.slice(0,expanded ? filtered.length : 3)) {
    const row = make('article','project');
    const period = proj.fim ? (proj.inicio === proj.fim ? proj.inicio : proj.inicio + '–' + proj.fim) : 'Desde ' + proj.inicio;
    const label = make('span','time',period + ' · ' + proj.instituicao);
    const detail = make('div');
    detail.append(make('h4','title',proj.titulo));
    const pieces = [proj.tipo,'Coordenação de ' + proj.coordenacao];
    if (proj.apoio) pieces.push('Apoio do ' + proj.apoio);
    detail.append(make('p','',pieces.join(' · ').replace('do FAPERGS','da FAPERGS')));
    row.append(label,detail);
    projectList.append(row);
  }
  showProjects.textContent = expanded ? 'Mostrar menos projetos' : 'Ver os ' + filtered.length + ' projetos ' + (activeProjects ? 'em andamento' : 'concluídos');
  showProjects.setAttribute('aria-expanded',String(expanded));
}
showProjects.addEventListener('click',() => {
  expanded = !expanded;
  renderProjects();
  if (!expanded) one('#projetos').scrollIntoView();
});
all('[data-project]').forEach(button => button.addEventListener('click', () => {
  activeProjects = button.dataset.project === 'ativos';
  all('[data-project]').forEach(b => b.setAttribute('aria-pressed',String(b === button)));
  expanded = false;
  renderProjects();
}));
renderProjects();

const kinds = {artigos:'Artigo em periódico',aceitos:'Artigo aceito',anais:'Trabalho em anais',livros:'Livro ou capítulo',apresentacoes:'Apresentação'};
const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const catalog = publicacoes.map(item => ({
  ...item, index:fold(Object.values(item).join(' '))
})).sort((a,b) => b.ano - a.ano || Object.keys(kinds).indexOf(a.tipo) - Object.keys(kinds).indexOf(b.tipo));
const form = one('.catalog');
const year = one('#ano');
const query = one('#busca');
const type = one('#tipo');
const clear = one('#limpar');
const results = one('#resultados');
const pages = one('#paginas');
const card = one('#ficha');
const amount = one('#quantidade');
const size = 5;
for (const y of new Set(catalog.map(p => p.ano))) year.add(new Option(String(y),String(y)));

function draw(page = 1) {
  const words = fold(query.value).trim().split(/\s+/);
  const list = catalog.filter(p => (!year.value || p.ano === Number(year.value)) &&
    (type.value === 'todos' || type.value === p.tipo) && words.every(word => p.index.includes(word)));
  const start = size * (page-1);
  const total = list.length;
  const last = Math.ceil(total/size);
  amount.textContent = total ? (start+1) + '–' + Math.min(start+size,total) + ' de ' + total + (total === 1 ? ' registro' : ' registros') : 'Nenhum resultado';
  clear.hidden = !query.value && !year.value && type.value === 'todos';
  results.replaceChildren();
  if (!total) results.append(make('p','empty','Tente outro termo de busca ou remova um dos filtros.'));
  for (const pub of list.slice(start,start+size)) {
    const btn = make('button','pub');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup','dialog');
    const label = make('span','time',String(pub.ano));
    label.append(make('span','',kinds[pub.tipo]));
    const text = make('span');
    text.append(make('span','title',pub.titulo));
    if (pub.veiculo || pub.detalhe) text.append(make('span','source',pub.veiculo || pub.detalhe));
    btn.append(label, text, one('.intro .solid .icon').cloneNode(true));
    btn.addEventListener('click',() => openCard(pub));
    results.append(btn);
  }
  pages.replaceChildren();
  pages.hidden = last <= 1;
  if (last <= 1) return;
  function addPage(label, n) {
    const link = make('button','',String(label));
    link.disabled = n<1 || n>last;
    if (n === page) link.setAttribute('aria-current','page');
    if (typeof label === 'number') link.setAttribute('aria-label', 'Página ' + n);
    link.addEventListener('click', () => {
      draw(n);
      amount.tabIndex = -1;
      amount.focus({preventScroll:true});
      form.scrollIntoView();
    });
    pages.append(link);
  }
  addPage('Anterior',page-1);
  const lo = Math.max(1,Math.min(last-2,page-1));
  for (let i=lo; i<=Math.min(last,lo+2); i++) addPage(i,i);
  addPage('Próxima',page+1);
}
form.addEventListener('submit', event => {event.preventDefault();draw()});
query.addEventListener('input', () => draw());
[year,type].forEach(field => field.addEventListener('change', () => draw()));
clear.addEventListener('click', () => {form.reset();draw();query.focus()});
all('[data-category]').forEach(link => link.addEventListener('click', () => {
  form.reset();
  type.value = link.dataset.category;
  draw();
}));
draw();

let reference = '';
function openCard(pub) {
  const box = one('#obra');
  const source = one('#original');
  const desc = pub.tipo === 'livros' ? pub.detalhe : kinds[pub.tipo];
  const head = make('h3','',pub.titulo);
  head.id = 'titulo-obra';
  box.replaceChildren(make('p','meta',desc + ' · ' + pub.ano), head, make('p','',pub.autores));
  const publication = pub.edicao || [pub.veiculo || pub.detalhe,pub.volume && 'v. ' + pub.volume,
    pub.numero && 'n. ' + pub.numero,pub.paginas && 'p. ' + pub.paginas].filter(Boolean).join(', ');
  if (publication) box.append(make('p','',publication));
  if (pub.termos) box.append(make('p','','Palavras-chave · ' + pub.termos));
  const url = pub.doi ? 'https://doi.org/'+pub.doi : pub.link;
  source.hidden = !url;
  if (url) {
    source.href = url;
    source.textContent = pub.doi ? 'Acessar DOI' : 'Acessar trabalho';
  } else source.removeAttribute('href');
  if (pub.doi) box.append(make('p','', 'DOI ' + pub.doi));
  const end = s => s && !/[.!?]$/.test(s) ? s + '.' : s;
  reference = [end(pub.autores),end(pub.titulo),end(publication),!pub.edicao && pub.ano + '.',pub.tipo === 'aceitos' && 'Aceito para publicação.',url].filter(Boolean).join(' ');
  one('.copy-note').textContent = '';
  card.showModal();
  card.scrollTop = 0;
}
card.addEventListener('click', event => {
  if (event.target !== card) return;
  const r = card.getBoundingClientRect();
  if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) card.close();
});

let noteTimer;
all('[data-copy]').forEach(button => button.addEventListener('click', async () => {
  const email = button.dataset.copy === 'email';
  const notice = one(email ? '#aviso' : '.copy-note');
  const value = email ? one('.email a').textContent.trim() : reference;
  clearTimeout(noteTimer);
  one('#aviso').textContent = '';
  try {
    await navigator.clipboard.writeText(value);
    notice.textContent = email ? 'E-mail copiado' : 'Referência copiada';
    noteTimer = setTimeout(() => {notice.textContent=''},2600);
  } catch {
    notice.textContent = value;
    const selection = window.getSelection();
    selection.selectAllChildren(notice);
    if (email) noteTimer = setTimeout(() => {notice.textContent=''},9500);
  }
}));
