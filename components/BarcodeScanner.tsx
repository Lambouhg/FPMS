'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Volume2, Keyboard, Usb } from 'lucide-react';

interface BarcodeScannerProps {
  onScanSuccess: (decodedText: string) => void;
}

export function BarcodeScanner({ onScanSuccess }: BarcodeScannerProps) {
  const [mode, setMode] = useState<'loading' | 'camera' | 'manual'>('loading');
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<any>(null);
  const lastScannedRef = useRef<string>('');
  const cooldownRef = useRef<boolean>(false);
  const onScanSuccessRef = useRef(onScanSuccess);
  const mountedRef = useRef(true);

  onScanSuccessRef.current = onScanSuccess;

  const playBeep = () => {
    try {
      const audioCtx = new AudioContext();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.frequency.value = 1800;
      gainNode.gain.value = 0.3;
      oscillator.start();
      setTimeout(() => { oscillator.stop(); audioCtx.close(); }, 150);
    } catch { /* Audio not supported */ }
  };

  const handleScannedCode = (code: string) => {
    if (cooldownRef.current || code === lastScannedRef.current || !code.trim()) return;

    lastScannedRef.current = code;
    cooldownRef.current = true;

    playBeep();
    if (typeof window !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(200);
    }

    onScanSuccessRef.current(code.trim());

    setTimeout(() => {
      cooldownRef.current = false;
      lastScannedRef.current = '';
    }, 2000);
  };

  useEffect(() => {
    mountedRef.current = true;

    // Kiểm tra camera có sẵn không
    async function checkCamera() {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasCamera = devices.some(d => d.kind === 'videoinput');

        if (!hasCamera) {
          if (mountedRef.current) {
            setMode('manual');
            setError(null);
          }
          return;
        }

        // Có camera → Load html5-qrcode động
        const { Html5Qrcode } = await import('html5-qrcode');
        if (!mountedRef.current) return;

        const html5QrCode = new Html5Qrcode("reader");
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: "environment" },
          { fps: 15, qrbox: { width: 280, height: 150 }, aspectRatio: 1.5 },
          (decodedText) => handleScannedCode(decodedText),
          () => {}
        );

        if (mountedRef.current) setMode('camera');
      } catch {
        if (mountedRef.current) {
          setMode('manual');
          setError('Không thể mở camera. Đang dùng chế độ nhập tay.');
        }
      }
    }

    checkCamera();

    // Hỗ trợ máy quét USB/Bluetooth (keyboard wedge mode)
    let buffer = '';
    let timer: ReturnType<typeof setTimeout>;

    const handleKeyPress = (e: KeyboardEvent) => {
      // Bỏ qua nếu đang focus vào ô input
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;

      if (e.key === 'Enter' && buffer.length > 3) {
        handleScannedCode(buffer);
        buffer = '';
        return;
      }

      if (e.key.length === 1) {
        buffer += e.key;
        clearTimeout(timer);
        timer = setTimeout(() => { buffer = ''; }, 100);
      }
    };

    window.addEventListener('keypress', handleKeyPress);

    return () => {
      mountedRef.current = false;
      window.removeEventListener('keypress', handleKeyPress);
      clearTimeout(timer);
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(() => {});
          }
        } catch { /* ignore */ }
        scannerRef.current = null;
      }
    };
  }, []);

  return (
    <div className="space-y-4">
      {/* Camera view (ẩn nếu không có camera) */}
      {mode !== 'manual' && (
        <div
          id="reader"
          className="w-full max-w-md mx-auto overflow-hidden rounded-2xl bg-gray-900 min-h-[250px] relative"
        >
          {mode === 'loading' && (
            <div className="absolute inset-0 flex items-center justify-center text-white/60">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white/60" />
            </div>
          )}
        </div>
      )}

      {/* Chế độ nhập tay (khi không có camera) */}
      {mode === 'manual' && (
        <div className="bg-blue-50 border-2 border-dashed border-blue-200 rounded-2xl p-8 text-center">
          <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Usb className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">Chế độ máy quét / Nhập tay</h3>
          <p className="text-sm text-gray-500 mb-1">
            Dùng <strong>máy quét USB/Bluetooth</strong> để quét mã vạch trực tiếp
          </p>
          <p className="text-xs text-gray-400">
            Hoặc nhập mã vạch thủ công ở ô bên dưới
          </p>

          {error && (
            <div className="mt-4 bg-yellow-50 text-yellow-700 p-3 rounded-xl text-xs border border-yellow-200">
              <CameraOff className="w-4 h-4 inline mr-1" />
              {error}
            </div>
          )}
        </div>
      )}

      {/* Trạng thái */}
      <div className="flex items-center justify-center gap-4 text-xs text-gray-400">
        {mode === 'camera' && (
          <span className="flex items-center gap-1 text-green-600 font-medium">
            <Camera className="w-3.5 h-3.5 animate-pulse" /> Camera đang hoạt động
          </span>
        )}
        <span className="flex items-center gap-1"><Volume2 className="w-3 h-3" /> Có âm thanh</span>
        <span>•</span>
        <span className="flex items-center gap-1"><Keyboard className="w-3 h-3" /> Hỗ trợ máy quét USB</span>
      </div>
    </div>
  );
}
