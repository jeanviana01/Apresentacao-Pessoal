import { menu } from './itens.js?v=demo';

const labels = { combos: 'Combos', burgers: 'Lanches', porcoes: 'Porções', adicionais: 'Adicionais', bebidas: 'Bebidas', sobremesas: 'Sobremesas' };
const twoColumnSheets = new Set(['ref-detalhes', 'ref-drinks']);
const beverageGroups = [
  ['Bebidas', menu.bebidas.slice(0, 15)],
  ['Cervejas', menu.bebidas.slice(15, 20)],
  ['Drinks', menu.bebidas.slice(20)],
];
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const normalize = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR');
const groups = Object.entries(menu).flatMap(([category, items]) =>
  category === 'bebidas'
    ? beverageGroups.map(([label, drinks]) => [category, label, drinks])
    : [[category, labels[category], items]]
).map(([category, label, items]) => ({
  category,
  label,
  items: items.map(([name, price, [photoSheet, photoIndex]]) => ({
    name,
    searchText: normalize(name + ' ' + label +
      (label === 'Bebidas' ? ' refrigerantes águas energéticos' : '')),
    price,
    photoSheet,
    photoIndex,
  })),
}));
const query = new URLSearchParams(location.search);
const search = document.querySelector('#menu-search');
const productList = document.querySelector('#menu-items');
const resultCount = document.querySelector('#menu-results');
const filters = document.querySelectorAll('[data-category]');
const requestedCategory = query.get('categoria');
let category = Object.hasOwn(labels, requestedCategory) ? requestedCategory : 'todos';

function el(tag, className, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function renderMenu() {
  const text = normalize(search.value.trim());
  const sections = groups.filter(group => category === 'todos' || group.category === category)
    .map(group => ({ ...group, items: group.items.filter(item => item.searchText.includes(text)) }))
    .filter(group => group.items.length > 0);
  const count = sections.reduce((total, group) => total + group.items.length, 0);
  resultCount.textContent = count === 1 ? '1 item' : count + ' itens';
  for (const button of filters) {
    button.setAttribute('aria-pressed', String(button.dataset.category === category));
  }
  if (count === 0) {
    productList.replaceChildren(el('p', 'menu-empty', 'Nenhum item encontrado. Tente outro nome ou categoria.'));
    return;
  }
  productList.replaceChildren(...sections.map(group => {
    const section = el('section', 'menu-group');
    const heading = el('h2', '', group.label);
    const list = el('div', ['burgers', 'combos'].includes(group.category) ? 'product-list burger-grid' : 'product-list');
    for (const item of group.items) {
      const article = el('article', 'product');
      const photo = el('div', 'product-photo');
      photo.setAttribute('role', 'img');
      photo.setAttribute('aria-label', 'Foto ilustrativa de ' + item.name);
      if (item.photoIndex === null) {
        photo.classList.add('package-photo');
        const packshot = el('img', '');
        packshot.src = 'menu-' + item.photoSheet + '.png';
        packshot.alt = '';
        packshot.loading = 'lazy';
        photo.append(packshot);
      } else {
        const columns = twoColumnSheets.has(item.photoSheet) ? 2 : 4;
        const percent = 100 / (columns - 1);
        photo.style.backgroundImage = 'url("menu-' + item.photoSheet + '.jpg")';
        photo.style.backgroundSize = columns * 100 + '% ' + columns * 100 + '%';
        photo.style.backgroundPosition = (item.photoIndex % columns) * percent + '% ' +
          Math.floor(item.photoIndex / columns) * percent + '%';
      }
      const info = el('div', 'product-info');
      info.append(el('h3', '', item.name));
      article.append(photo, info, el('strong', 'product-price', currency.format(item.price)));
      list.append(article);
    }
    section.append(heading, list);
    return section;
  }));
}

search.value = query.get('busca') ?? '';
search.addEventListener('input', renderMenu);
for (const button of filters) {
  button.addEventListener('click', () => {
    category = button.dataset.category;
    renderMenu();
  });
}
renderMenu();
