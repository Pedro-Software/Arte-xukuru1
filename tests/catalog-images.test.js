import { expect, it, vi } from 'vitest';
import { requireSupabase } from '../assets/js/lib/supabaseClient.js';
import { fetchPublicCatalog } from '../assets/js/services/products.js';
import { getProductPhoto } from '../assets/js/services/productPhotos.js';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

vi.mock('../assets/js/lib/supabaseClient.js', () => ({ requireSupabase: vi.fn() }));

it('usa fotos públicas do CMS e mantém a foto local quando só há rascunhos', async () => {
  const products = [
    { id: 'ceramica', legacy_id: 1 },
    { id: 'colar', legacy_id: 2, image_alt: 'Colar artesanal' },
    { id: 'sabonete', legacy_id: 3, slug: 'sabonete-de-aroeira' },
    { id: 'sem-foto' }
  ];
  const images = [
    { product_id: 'ceramica', storage_bucket: 'xukuru-public', storage_path: 'ceramica/frente.jpg' },
    { product_id: 'ceramica', storage_bucket: 'xukuru-public', storage_path: 'ceramica/capa.jpg', is_cover: true, alt_text: 'Vista lateral' },
    { product_id: 'colar', storage_bucket: 'xukuru-public', storage_path: 'colar/frente.jpg' },
    { product_id: 'sabonete', storage_bucket: 'xukuru-drafts', storage_path: 'sabonete/rascunho.jpg', is_cover: true }
  ];
  const baseUrl = 'https://example.supabase.co/storage/v1/object/public/xukuru-public/';
  const getPublicUrl = vi.fn(path => ({ data: { publicUrl: baseUrl + path } }));
  const storageFrom = vi.fn(() => ({ getPublicUrl }));
  const imagesQuery = {
    eq: vi.fn((column, value) => {
      const data = images.filter(image => image[column] === value);
      return { order: () => ({ order: async () => ({ data }) }) };
    })
  };
  requireSupabase.mockReturnValue({
    from: table => ({
      select: () => table === 'public_product_images' ? imagesQuery : {
        order: () => ({ order: async () => ({ data: table === 'public_products' ? products : [] }) })
      }
    }),
    storage: { from: storageFrom }
  });

  const { products: catalog } = await fetchPublicCatalog();
  const soapFallback = getProductPhoto('sabonete-de-aroeira');

  expect(imagesQuery.eq).toHaveBeenCalledWith('storage_bucket', 'xukuru-public');
  expect(storageFrom).toHaveBeenCalledWith('xukuru-public');
  expect(getPublicUrl).not.toHaveBeenCalledWith('sabonete/rascunho.jpg');
  expect(catalog).toMatchObject([
    {
      id: 'ceramica', image: baseUrl + 'ceramica/capa.jpg', imageAlt: 'Vista lateral',
      gallery: [baseUrl + 'ceramica/capa.jpg', baseUrl + 'ceramica/frente.jpg']
    },
    { id: 'colar', image: baseUrl + 'colar/frente.jpg', imageAlt: 'Colar artesanal' },
    { id: 'sabonete', image: soapFallback.url, imageAlt: soapFallback.alt, gallery: [soapFallback.url] },
    { id: 'sem-foto', image: '', gallery: [] }
  ]);
});

it('associa cada produto à foto local correta e inclui somente arquivos existentes', () => {
  const pairs = [
    ['pomada-jeti-radya', 'Pomada.jpeg'],
    ['oleo-de-canelinha', 'oleo_canelinha.jpeg'],
    ['hidrolato-de-canelinha', 'hidrolato.jpeg'],
    ['po-de-jua', 'po_de_jua.jpeg'],
    ['protetor-labial', 'protetor_labial.jpeg'],
    ['sabonete-de-aroeira', 'sabonete_de_aroeira.jpeg']
  ];
  for (const [slug, filename] of pairs) {
    const photo = getProductPhoto(slug);
    expect(photo.url).toBe(new URL(`../imgs/${filename}`, import.meta.url).href);
    expect(existsSync(fileURLToPath(photo.url))).toBe(true);
    expect(photo.alt.length).toBeGreaterThan(10);
  }
  expect(getProductPhoto('produto-sem-foto')).toBeUndefined();
  expect(getProductPhoto('pomada-anti-inflamatoria-e-analgesica')).toEqual(getProductPhoto('pomada-jeti-radya'));
});

it('prioriza a capa e a galeria do painel para o sabonete e preserva os dados do catálogo', async () => {
  const product = {
    id: '30f3777b-4936-458e-86c0-827bc9dbf1e4', slug: 'sabonete-de-aroeira',
    title: 'Sabonete de aroeira', price: '15.00', stock: 5, legacy_id: 3
  };
  const data = {
    public_products: [product], public_categories: [],
    public_product_images: [
      { product_id: product.id, storage_bucket: 'xukuru-public', storage_path: 'sabonete/verso.jpg' },
      { product_id: product.id, storage_bucket: 'xukuru-public', storage_path: 'sabonete/capa.jpg', is_cover: true, alt_text: 'Foto da embalagem atual' }
    ]
  };
  requireSupabase.mockReturnValue({
    from: table => {
      const query = { select: () => query, eq: () => query, order: () => query,
        then: resolve => Promise.resolve({ data: data[table] }).then(resolve) };
      return query;
    },
    storage: { from: () => ({ getPublicUrl: path => ({ data: { publicUrl: 'https://example.com/' + path } }) }) }
  });
  const { products } = await fetchPublicCatalog();
  expect(products).toMatchObject([{
    id: product.id, legacyId: 3, title: product.title, price: 15, stock: 5,
    image: 'https://example.com/sabonete/capa.jpg', imageAlt: 'Foto da embalagem atual',
    gallery: ['https://example.com/sabonete/capa.jpg', 'https://example.com/sabonete/verso.jpg']
  }]);
});
