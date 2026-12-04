import { expect, it, vi } from 'vitest';
import { requireSupabase } from '../assets/js/lib/supabaseClient.js';
import { fetchPublicCatalog } from '../assets/js/services/products.js';
import { getProductPhoto } from '../assets/js/services/productPhotos.js';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

vi.mock('../assets/js/lib/supabaseClient.js', () => ({ requireSupabase: vi.fn() }));

it('usa a capa publicada do CMS em produtos legados e ignora fotos privadas', async () => {
  const products = [
    { id: 'ceramica', legacy_id: 1 },
    { id: 'colar', legacy_id: 2, image_alt: 'Colar artesanal' },
    { id: 'sabonete', legacy_id: 3 }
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

  expect(imagesQuery.eq).toHaveBeenCalledWith('storage_bucket', 'xukuru-public');
  expect(storageFrom).toHaveBeenCalledWith('xukuru-public');
  expect(getPublicUrl).not.toHaveBeenCalledWith('sabonete/rascunho.jpg');
  expect(catalog).toMatchObject([
    {
      id: 'ceramica', image: baseUrl + 'ceramica/capa.jpg', imageAlt: 'Vista lateral',
      gallery: [baseUrl + 'ceramica/capa.jpg', baseUrl + 'ceramica/frente.jpg']
    },
    { id: 'colar', image: baseUrl + 'colar/frente.jpg', imageAlt: 'Colar artesanal' },
    { id: 'sabonete', image: '', gallery: [] }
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

it('usa a foto nova sem misturar a galeria antiga e preserva dados e UUID do Supabase', async () => {
  const product = {
    id: '30f3777b-4936-458e-86c0-827bc9dbf1e4', slug: 'pomada-jeti-radya',
    title: 'Pomada — 80 g', price: '35.00', stock: 8, legacy_id: 5
  };
  const data = {
    public_products: [product], public_categories: [],
    public_product_images: [{ product_id: product.id, storage_path: 'pomada/antiga.jpg', is_cover: true }]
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
  const photo = getProductPhoto(product.slug);
  expect(products).toMatchObject([{
    id: product.id, legacyId: 5, title: product.title, price: 35, stock: 8,
    image: photo.url, imageAlt: photo.alt, gallery: [photo.url]
  }]);
});
