import { requireSupabase } from '../lib/supabaseClient.js';
import { getProductPhoto } from './productPhotos.js';

export async function fetchPublicCatalog() {
  const client = requireSupabase();
  const publicBucket = 'xukuru-public';
  const [productsResult, categoriesResult, imagesResult] = await Promise.all([
    client.from('public_products').select('*').order('sort_order').order('title'),
    client.from('public_categories').select('*').order('sort_order').order('name'),
    client.from('public_product_images').select('*').eq('storage_bucket', publicBucket).order('sort_order').order('id')
  ]);
  for (const result of [productsResult, categoriesResult, imagesResult]) if (result.error) throw result.error;

  const imageGroups = new Map();
  const storage = client.storage.from(publicBucket);
  for (const image of imagesResult.data || []) {
    const list = imageGroups.get(image.product_id) || [];
    const { data: { publicUrl } } = storage.getPublicUrl(image.storage_path);
    list.push({ ...image, url: publicUrl });
    imageGroups.set(image.product_id, list);
  }
  const products = (productsResult.data || []).map(row => {
    const gallery = imageGroups.get(row.id) || [];
    const cover = gallery.find(image => image.is_cover) || gallery[0];
    const localPhoto = cover ? undefined : getProductPhoto(row.slug);
    return {
      id: row.id,
      legacyId: row.legacy_id,
      title: row.title,
      category: row.category_slug,
      categoryName: row.category_name,
      price: Number(row.price),
      featured: Boolean(row.featured),
      artisan: row.artisan || 'Não informado',
      village: row.village || 'Não informado',
      image: cover?.url || localPhoto?.url || '',
      imageAlt: cover?.alt_text || localPhoto?.alt || row.image_alt || row.title,
      gallery: cover ? [cover.url, ...gallery.filter(image => image !== cover).map(image => image.url)] : localPhoto ? [localPhoto.url] : [],
      materials: row.materials || 'Não informado',
      description: row.description || row.short_description || '',
      dimensions: row.dimensions || 'Não informadas',
      weight: row.weight || 'Não informado',
      stock: Number(row.stock),
      sortOrder: row.sort_order
    };
  });
  return { products, categories: categoriesResult.data || [] };
}
