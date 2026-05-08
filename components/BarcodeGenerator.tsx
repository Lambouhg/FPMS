'use client';

import { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

interface BarcodeDisplayProps {
  value: string;
  width?: number;
  height?: number;
  showText?: boolean;
}

export function BarcodeDisplay({ value, width = 2, height = 80, showText = true }: BarcodeDisplayProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (svgRef.current && value) {
      try {
        JsBarcode(svgRef.current, value, {
          format: 'CODE128',
          width,
          height,
          displayValue: showText,
          fontSize: 14,
          margin: 10,
          background: '#ffffff',
          lineColor: '#000000',
        });
      } catch {
        // Fallback nếu mã vạch không hợp lệ
      }
    }
  }, [value, width, height, showText]);

  if (!value) return null;

  return <svg ref={svgRef} className="max-w-full" />;
}

// Tạo mã vạch tự động theo format: KHUON-YYYYMMDD-XXX
export function generateBarcode(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.floor(Math.random() * 900 + 100); // 100-999
  return `KN-${date}-${random}`;
}

// In mã vạch
export function printBarcode(barcode: string, itemName: string) {
  const printWindow = window.open('', '_blank', 'width=400,height=300');
  if (!printWindow) return;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>In mã vạch - ${barcode}</title>
      <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"><\/script>
      <style>
        body { margin: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; font-family: sans-serif; }
        .label { text-align: center; padding: 10px; border: 1px dashed #ccc; }
        .label h3 { margin: 0 0 8px; font-size: 14px; }
        @media print { .label { border: none; } }
      </style>
    </head>
    <body>
      <div class="label">
        <h3>${itemName}</h3>
        <svg id="barcode"></svg>
      </div>
      <script>
        JsBarcode("#barcode", "${barcode}", {
          format: "CODE128",
          width: 2,
          height: 60,
          displayValue: true,
          fontSize: 14,
          margin: 5,
        });
        setTimeout(() => { window.print(); }, 300);
      <\/script>
    </body>
    </html>
  `);
  printWindow.document.close();
}
