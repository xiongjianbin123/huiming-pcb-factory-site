import type { Equipment, ManualsIndex, SceneConfig, SOP, Zone } from './types';

const PUBLIC_BASE = import.meta.env.BASE_URL;
const DATA_BASE = `${PUBLIC_BASE}data`;
const cache = new Map<string, unknown>();

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${DATA_BASE}/${path}`, { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`加载 ${path} 失败：HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function loadSceneConfig(): Promise<SceneConfig> {
  if (cache.has('scene-config')) return cache.get('scene-config') as SceneConfig;
  const v = await fetchJson<SceneConfig>('scene-config.json');
  cache.set('scene-config', v);
  return v;
}

export async function loadEquipment(): Promise<Equipment[]> {
  if (cache.has('equipment')) return cache.get('equipment') as Equipment[];
  const v = await fetchJson<Equipment[]>('equipment.json');
  cache.set('equipment', v);
  return v;
}

export async function loadZones(): Promise<Zone[]> {
  if (cache.has('zones')) return cache.get('zones') as Zone[];
  const v = await fetchJson<Zone[]>('zones.json');
  cache.set('zones', v);
  return v;
}

export async function loadSOPs(): Promise<SOP[]> {
  if (cache.has('sops')) return cache.get('sops') as SOP[];
  const v = await fetchJson<SOP[]>('sops.json');
  cache.set('sops', v);
  return v;
}

export async function loadManualsIndex(): Promise<ManualsIndex> {
  if (cache.has('manuals-index')) return cache.get('manuals-index') as ManualsIndex;
  // manuals-index 在 public/ 根目录
  const res = await fetch(`${PUBLIC_BASE}manuals-index.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`加载 manuals-index 失败：HTTP ${res.status}`);
  const v = (await res.json()) as ManualsIndex;
  cache.set('manuals-index', v);
  return v;
}

export async function loadAll() {
  const [sceneConfig, equipment, zones, sops, manualsIndex] = await Promise.all([
    loadSceneConfig(),
    loadEquipment(),
    loadZones(),
    loadSOPs(),
    loadManualsIndex(),
  ]);
  return { sceneConfig, equipment, zones, sops, manualsIndex };
}
