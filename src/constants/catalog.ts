import type { Category, PackType, WritingSubcategory } from '@/types/inventory';

export const CATEGORIES: Category[] = [
  'Escritura',
  'Cuadernos y Papel',
  'Arte y Manualidades',
  'Oficina',
  'Mochilas y Accesorios',
];

export const WRITING_SUBCATEGORIES: WritingSubcategory[] = [
  'Lapicero',
  'Lápiz',
  'Plumón',
  'Resaltador',
  'Otros',
];

export const PACK_TYPES: { label: PackType; defaultUnits: number }[] = [
  { label: 'Caja x 12', defaultUnits: 12 },
  { label: 'Caja x 24', defaultUnits: 24 },
  { label: 'Caja x 50', defaultUnits: 50 },
  { label: 'Caja x 6', defaultUnits: 6 },
  { label: 'Blíster x 4', defaultUnits: 4 },
  { label: 'Docena', defaultUnits: 12 },
  { label: 'Paquete x 500', defaultUnits: 500 },
  { label: 'Millar', defaultUnits: 1000 },
  { label: 'Unidad', defaultUnits: 1 },
];
