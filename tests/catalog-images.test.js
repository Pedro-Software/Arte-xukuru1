import { expect, it, vi } from 'vitest';
import { requireSupabase } from '../assets/js/lib/supabaseClient.js';
import { fetchPublicCatalog } from '../assets/js/services/products.js';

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
