import { useMemo } from 'react';
import { formatPEN } from '@/utils/formatters';

interface BarcodePreviewProps {
  ean13: string;
  sku: string;
  productName: string;
  brand: string;
  unitPrice: number;
  wholesalePrice: number;
  packType: string;
  compact?: boolean;
}

const LEFT_ODD: Record<string, string> = {
  '0': '0001101',
  '1': '0011001',
  '2': '0010011',
  '3': '0111101',
  '4': '0100011',
  '5': '0110001',
  '6': '0101111',
  '7': '0111011',
  '8': '0110111',
  '9': '0001011',
};

const LEFT_EVEN: Record<string, string> = {
  '0': '0100111',
  '1': '0110011',
  '2': '0011011',
  '3': '0100001',
  '4': '0011101',
  '5': '0111001',
  '6': '0000101',
  '7': '0010001',
  '8': '0001001',
  '9': '0010111',
};

const RIGHT_CODE: Record<string, string> = {
  '0': '1110010',
  '1': '1100110',
  '2': '1101100',
  '3': '1000010',
  '4': '1011100',
  '5': '1001110',
  '6': '1010000',
  '7': '1000100',
  '8': '1001000',
  '9': '1110100',
};

const PARITY_PATTERN: Record<string, string> = {
  '0': 'OOOOOO',
  '1': 'OOEOEE',
  '2': 'OOEEOE',
  '3': 'OOEEEO',
  '4': 'OEOOEE',
  '5': 'OEEOOE',
  '6': 'OEEEOO',
  '7': 'OEOEOE',
  '8': 'OEOEEO',
  '9': 'OEEOEO',
};

function encodeEan13(rawCode: string): string {
  const digits = rawCode.replace(/\D/g, '').padEnd(13, '0').slice(0, 13);
  const first = digits[0];
  const parity = PARITY_PATTERN[first] || 'OOOOOO';

  let bits = '101'; // start guard
  for (let i = 1; i <= 6; i++) {
    const ch = digits[i];
    bits += parity[i - 1] === 'O' ? LEFT_ODD[ch] : LEFT_EVEN[ch];
  }
  bits += '01010'; // center guard
  for (let i = 7; i <= 12; i++) {
    bits += RIGHT_CODE[digits[i]];
  }
  bits += '101'; // end guard
  return bits;
}

export function BarcodePreview({
  ean13,
  sku,
  productName,
  brand,
  unitPrice,
  wholesalePrice,
  packType,
  compact = false,
}: BarcodePreviewProps) {
  const normalized = ean13.replace(/\D/g, '').padEnd(13, '0').slice(0, 13);
  const bitString = useMemo(() => encodeEan13(normalized), [normalized]);

  const barWidth = compact ? 1.7 : 2.15;
  const totalWidth = bitString.length * barWidth;
  const height = compact ? 46 : 64;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm">
      <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
            {brand} · {sku}
          </p>
          <p className="truncate text-xs font-semibold text-slate-900">{productName}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono-num text-sm font-bold text-indigo-700">
            {formatPEN(unitPrice)}
          </p>
          <p className="font-mono-num text-[10px] text-slate-500">
            Mayor: {formatPEN(wholesalePrice)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-col items-center">
        <svg
          width={totalWidth}
          height={height}
          viewBox={`0 0 ${totalWidth} ${height}`}
          role="img"
          aria-label={`Código de barras EAN-13 ${normalized}`}
          className="max-w-full"
        >
          <rect x={0} y={0} width={totalWidth} height={height} fill="#ffffff" />
          {bitString.split('').map((bit, idx) => {
            if (bit !== '1') return null;
            const isGuard = idx < 3 || (idx >= 45 && idx < 50) || idx >= 92;
            return (
              <rect
                key={idx}
                x={idx * barWidth}
                y={2}
                width={barWidth}
                height={isGuard ? height - 4 : height - 10}
                fill="#09090b"
              />
            );
          })}
        </svg>
        <div className="mt-1 flex w-full items-center justify-between px-2 font-mono-num text-[11px] font-medium tracking-[0.18em] text-slate-800">
          <span>{normalized[0]}</span>
          <span>{normalized.slice(1, 7)}</span>
          <span>{normalized.slice(7, 13)}</span>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-[10px] text-slate-500">
        <span>Presentación: {packType}</span>
        <span>EAN-13 Estándar</span>
      </div>
    </div>
  );
}
