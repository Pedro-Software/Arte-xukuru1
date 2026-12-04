// Fotos fornecidas para estes produtos. URLs explícitas permitem que o Vite
// inclua os arquivos no build e também funcionam ao abrir pelo Live Server.
const photos = new Map([
  ['pomada-jeti-radya', { url: new URL('../../../imgs/Pomada.jpeg', import.meta.url).href, alt: 'Dois potes de pomada sobre uma folha verde' }],
  ['oleo-de-canelinha', { url: new URL('../../../imgs/oleo_canelinha.jpeg', import.meta.url).href, alt: 'Dois frascos de óleo de canelinha sobre folhas e uma pedra' }],
  ['hidrolato-de-canelinha', { url: new URL('../../../imgs/hidrolato.jpeg', import.meta.url).href, alt: 'Frascos de hidrolato de canelinha com válvula spray entre folhas' }],
  ['po-de-jua', { url: new URL('../../../imgs/po_de_jua.jpeg', import.meta.url).href, alt: 'Potes de pó de juá entre flores amarelas' }],
  ['protetor-labial', { url: new URL('../../../imgs/protetor_labial.jpeg', import.meta.url).href, alt: 'Dois potes abertos de protetor labial sobre folhas verdes' }],
  ['sabonete-de-aroeira', { url: new URL('../../../imgs/sabonete_de_aroeira.jpeg', import.meta.url).href, alt: 'Barra de sabonete de aroeira com rótulo entre flores amarelas' }]
]);

export function getProductPhoto(slug) {
  // Slug usado pelo cadastro já publicado antes da substituição do catálogo.
  return photos.get(slug === 'pomada-anti-inflamatoria-e-analgesica' ? 'pomada-jeti-radya' : slug);
}
