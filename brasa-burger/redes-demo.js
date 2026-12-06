const networks = [
  ['WhatsApp', 'whatsapp', 'whatsapp'],
  ['Instagram', 'instagram', 'instagram'],
  ['Facebook', 'facebook', 'facebook-f'],
];

const group = document.createElement('div');
group.className = 'social-demo';
group.setAttribute('role', 'group');
group.setAttribute('aria-label', 'Redes sociais demonstrativas');

const note = document.createElement('p');
note.className = 'social-demo-note';
note.setAttribute('role', 'status');
let dismiss;

for (const [name, style, icon] of networks) {
  const button = document.createElement('button');
  button.type = 'button';
  button.title = name + ' · demonstração';
  button.setAttribute('aria-label', button.title);
  button.className = style;
  const image = document.createElement('img');
  image.src = new URL('./social-' + icon + '.svg', import.meta.url);
  image.alt = '';
  button.append(image);
  button.addEventListener('click', () => {
    note.textContent = name + ' · botão demonstrativo.';
    clearTimeout(dismiss);
    dismiss = setTimeout(() => { note.textContent = ''; }, 2600);
  });
  group.append(button);
}

group.append(note);
document.body.append(group);
