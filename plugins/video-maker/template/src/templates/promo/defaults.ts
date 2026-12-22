import {promo} from '../../theme/promo';
import type {DiagonalSplitProps} from './DiagonalSplit';
import type {LocationPinProps} from './LocationPin';
import type {MosaicGridProps} from './MosaicGrid';
import type {PolaroidStackProps} from './PolaroidStack';
import type {PriceTagProps} from './PriceTag';
import type {QuestionHookProps} from './QuestionHook';
import type {SlashBarProps} from './SlashBar';
import type {SpecChipsProps} from './SpecChips';
import type {StickerTitleProps} from './StickerTitle';
import type {TriPanelProps} from './TriPanel';
import type {TypeCardsProps} from './TypeCards';

// Placeholder copy for a made-up business. Real projects override via props/<slug>-*.json.
const C = promo.colors;
const BASE = {format: 'portrait', background: 'transparent'} as const;

export const STICKER_TITLE: StickerTitleProps = {
  ...BASE, brand: '● NAMA BRAND', kickerLight: 'Menu', kickerBold: 'Spesial', title: 'Rasa Baru', subtitle: 'Sudah Ada',
  tagTop: 'Mulai', tagValue: '15', tagUnit: 'Rb', tagBottom: 'Minggu ini!',
  brandColor: C.brand, brandDark: C.brandDark, accent: C.accent, top: 300, durationSec: 4,
};

export const QUESTION_HOOK: QuestionHookProps = {
  ...BASE, line1: 'Ribet Terus', connector: 'atau', line2: 'Mau Praktis?', note: 'Cek dulu bedanya!',
  lineColor: C.white, highlight: C.accent, connectorColor: C.alert, scrim: true, top: 280, durationSec: 4,
};

export const TYPE_CARDS: TypeCardsProps = {
  ...BASE, kicker: 'Pilihan paket', heading: 'Nama Brand',
  cards: [
    {name: 'Paket Hemat', price: '50 Rb', spec: '1 porsi · 1 minum'},
    {name: 'Paket Berdua', price: '90 Rb', spec: '2 porsi · 2 minum'},
    {name: 'Paket Ramai', price: '160 Rb', spec: '4 porsi · 4 minum · Camilan'},
  ],
  brandColor: C.brand, accent: C.accent, durationSec: 5,
};

export const PRICE_TAG: PriceTagProps = {
  ...BASE, label: 'Mulai', value: 50, unit: 'Rb-an', badge: 'BARU', captionTop: 'Paket Hemat', captionBottom: 'Semua cabang',
  tagColor: C.accent, textColor: C.brandDark, badgeColor: C.alert, anchorX: 300, anchorY: 1000, durationSec: 4,
};

export const SPEC_CHIPS: SpecChipsProps = {
  ...BASE, title: 'Isi Paket Lengkap',
  specs: [
    {icon: 'users', value: 4, suffix: '', label: 'Orang'},
    {icon: 'clock', value: 2, suffix: 'jam', label: 'Durasi'},
    {icon: 'calendar', value: 30, suffix: 'hr', label: 'Berlaku'},
    {icon: 'gift', value: 3, suffix: '', label: 'Bonus'},
  ],
  brandColor: C.brand, ringColor: C.accent, top: 1060, durationSec: 4,
};

export const LOCATION_PIN: LocationPinProps = {
  ...BASE, place: 'Lokasi', area: 'Nama Jalan, Kota',
  landmarks: [
    {icon: 'car', text: '10 mnt dari pusat kota'},
    {icon: 'train', text: '5 mnt ke stasiun'},
    {icon: 'cart', text: 'Dekat pasar & halte'},
  ],
  pinColor: C.orange, brandColor: C.brand, groundX: 170, groundY: 1460, durationSec: 4.5,
};

export const SLASH_BAR: SlashBarProps = {
  ...BASE, title: 'Paket Hemat', detail: 'Mulai Rp 50 Rb-an · Kota', badge: 'PROMO',
  barColor: C.brand, slashColor: C.accent, badgeColor: C.alert, top: 1180, durationSec: 4,
};

const LAYOUT = {format: 'portrait', background: C.ink} as const;

export const TRI_PANEL: TriPanelProps = {
  ...LAYOUT, kicker: 'Di balik layar', title: 'Intip prosesnya',
  panels: [{label: 'Bahan'}, {label: 'Proses'}, {label: 'Hasil'}],
  footer: 'Nama Brand · Kota', accent: C.accent, durationSec: 5,
};

export const DIAGONAL_SPLIT: DiagonalSplitProps = {
  ...LAYOUT, left: {label: 'Sebelum'}, right: {label: 'Sesudah'}, title: 'Lihat Bedanya', badge: 'VS',
  topPct: 62, bottomPct: 38, accent: C.accent, durationSec: 4,
};

export const MOSAIC_GRID: MosaicGridProps = {
  ...LAYOUT,
  tiles: [{label: 'Bahan'}, {label: 'Alat'}, {label: 'Proses'}, {label: 'Tim'}, {label: 'Produk'}, {label: 'Detail'}, {label: 'Kemasan'}, {label: 'Toko'}, {label: 'Pembeli'}],
  title: 'Lihat semua isinya', zoomIndex: 4, zoomAtSec: 2.6, durationSec: 4,
};

export const POLAROID_STACK: PolaroidStackProps = {
  ...LAYOUT, kicker: 'Di Balik Layar', title: 'Intip\nDapur',
  photos: [
    {label: 'Bahan', caption: 'bahan pilihan'},
    {label: 'Proses', caption: 'dibuat tiap hari'},
    {label: 'Hasil', caption: 'siap disajikan'},
  ],
  brandColor: C.brand, brandDark: C.brandDark, accent: C.accent, durationSec: 4,
};
