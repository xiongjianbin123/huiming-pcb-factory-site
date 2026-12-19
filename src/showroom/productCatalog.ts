export interface ProductCell { text: string; colSpan: number; rowSpan: number }
export interface XuanProduct {
  image_kind?: string; id: string; name: string; official_name: string; family: string; model: string; image: string;
  gallery: string[]; intro: string; tags: string[]; features: string[];
  tables: {title: string; rows: ProductCell[][]}[]; diagrams: string[];
}

export function filterProducts<T extends Pick<XuanProduct, 'id' | 'name' | 'official_name' | 'family' | 'model'>>(products: T[], query: string, family: string) {
  const tokens = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return products.filter(p => (!family || p.family === family) && tokens.every(t => [p.id,p.name,p.official_name,p.family,p.model].join(' ').toLocaleLowerCase().includes(t)));
}
