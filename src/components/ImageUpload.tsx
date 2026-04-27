'use client';

import { useState, useCallback } from 'react';
import { Upload, X, ImageIcon } from 'lucide-react';

interface ImageUploadProps {
  onImageSelect: (file: File, preview: string) => void;
  preview?: string;
  onClear?: () => void;
}

export default function ImageUpload({ onImageSelect, preview, onClear }: ImageUploadProps) {
  const [dragging, setDragging] = useState(false);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    onImageSelect(file, url);
  }, [onImageSelect]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  if (preview) {
    return (
      <div className="relative rounded-xl overflow-hidden border border-gray-700">
        <img src={preview} alt="업로드된 차트" className="w-full max-h-96 object-contain bg-gray-900" />
        <button
          onClick={onClear}
          className="absolute top-2 right-2 w-8 h-8 bg-gray-900/80 hover:bg-gray-800 border border-gray-700 rounded-full flex items-center justify-center transition-colors"
        >
          <X size={14} className="text-gray-400" />
        </button>
      </div>
    );
  }

  return (
    <label
      className={`flex flex-col items-center justify-center w-full h-56 border-2 border-dashed rounded-xl cursor-pointer transition-all ${
        dragging ? 'border-blue-500 bg-blue-500/5' : 'border-gray-700 hover:border-gray-600 bg-[#161b27] hover:bg-[#1c2235]'
      }`}
      onDragOver={e => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input type="file" accept="image/*" className="hidden" onChange={handleChange} />
      <div className="flex flex-col items-center gap-3 text-center px-6">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
          dragging ? 'bg-blue-500/20' : 'bg-gray-800'
        }`}>
          {dragging ? <Upload size={22} className="text-blue-400" /> : <ImageIcon size={22} className="text-gray-500" />}
        </div>
        <div>
          <p className="text-gray-300 text-sm font-medium">차트 이미지를 드래그하거나 클릭하여 업로드</p>
          <p className="text-gray-600 text-xs mt-1">PNG, JPG, WEBP 지원 · 캡처 화면, 증권사 앱 스크린샷 모두 가능</p>
        </div>
      </div>
    </label>
  );
}
