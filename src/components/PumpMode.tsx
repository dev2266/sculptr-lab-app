import React, { useState } from 'react';
import { Camera as CameraIcon, X, Download, RefreshCw, Share2 } from 'lucide-react';
import { haptics } from '../lib/haptics';
import { dbService } from '../lib/db';
import { Camera, CameraResultType, CameraSource, CameraDirection } from '@capacitor/camera';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { useToast } from '../contexts/ToastContext';
import { toLocalDateKey } from '../lib/splitTemplates';
import { cn } from '../lib/utils';
import { UI_TOKENS } from '../lib/uiTokens';

interface PumpModeProps {
  onClose: () => void;
}

export const PumpMode: React.FC<PumpModeProps> = ({ onClose }) => {
  const { showToast } = useToast();
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<CameraDirection>(CameraDirection.Front);

  const capturePhoto = async () => {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
        direction: facingMode,
      });

      if (image.dataUrl) {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          if (context) {
            canvas.width = img.width;
            canvas.height = img.height;
            context.drawImage(img, 0, 0);

            context.fillStyle = 'rgba(200, 117, 51, 0.85)';
            context.font = '600 36px sans-serif';
            context.textAlign = 'right';
            context.fillText('SCULPTR LAB', canvas.width - 20, canvas.height - 56);
            context.font = '600 20px sans-serif';
            context.fillText(new Date().toLocaleDateString(), canvas.width - 20, canvas.height - 28);

            setCapturedImage(canvas.toDataURL('image/png'));
            haptics.success();
          }
        };
        img.src = image.dataUrl;
      }
    } catch (err) {
      if (err instanceof Error && (err.message.includes('User cancelled') || err.message.includes('cancelled'))) {
        return;
      }
      console.error('Error capturing photo:', err);
      showToast('Camera access failed or was cancelled', 'error');
    }
  };

  const downloadPhoto = async () => {
    if (capturedImage) {
      try {
        const today = toLocalDateKey(new Date());
        await dbService.savePumpImage(today, capturedImage);

        const fileName = `sculptr-lab-checkin-${new Date().getTime()}.png`;
        const base64Data = capturedImage.split(',')[1];

        await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Documents,
        });

        showToast('Photo saved', 'success');
        haptics.success();
      } catch (err) {
        console.error('Error saving photo:', err);
        showToast('Failed to save photo', 'error');
      }
    }
  };

  const sharePhoto = async () => {
    if (capturedImage) {
      try {
        await Share.share({
          title: 'Sculptr Lab Check-in',
          text: 'Workout check-in photo.',
          url: capturedImage,
          dialogTitle: 'Share photo',
        });
        haptics.success();
      } catch (err) {
        console.error('Error sharing:', err);
      }
    }
  };

  const toggleCamera = () => {
    setFacingMode((prev) => (prev === CameraDirection.Front ? CameraDirection.Rear : CameraDirection.Front));
    haptics.light();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#0E0F10] flex flex-col">
      <div aria-hidden="true" className="app-ambient-backdrop" />

      <div className="relative z-10 px-4 h-[56px] pt-[env(safe-area-inset-top)] glass-strong rounded-none border-x-0 border-t-0 flex justify-between items-center shrink-0">
        <div className="min-w-0">
          <span className="text-[0.75rem] font-semibold tracking-[0.2em] uppercase text-[#AEB4BD] block leading-none">
            SCULPTR LAB
          </span>
          <h2 className="text-[1.0625rem] font-semibold tracking-[-0.02em] text-[#F2F2F0] leading-tight mt-0.5">Progress photo</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={UI_TOKENS.iconCircleNested}
        >
          <X size={20} />
        </button>
      </div>

      <div className="relative z-10 flex-1 overflow-hidden flex items-center justify-center p-4">
        {!capturedImage ? (
          <div className={cn(UI_TOKENS.card, 'p-6 flex flex-col items-center gap-4 text-center max-w-xs w-full')}>
            <div className="w-20 h-20 rounded-[18px] bg-white/[0.06] border border-white/[0.14] flex items-center justify-center">
              <CameraIcon size={32} className="text-[#AEB4BD]" />
            </div>
            <div>
              <p className="text-[0.9375rem] font-medium text-[#F2F2F0]">Take a progress photo</p>
              <p className="text-[0.8125rem] text-[#AEB4BD] mt-1">Stored locally with your training logs</p>
            </div>
          </div>
        ) : (
          <img
            src={capturedImage}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-contain rounded-[20px]"
            alt="Captured check-in"
          />
        )}
      </div>

      <div className="relative z-10 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] glass-strong rounded-none border-x-0 border-b-0 flex justify-around items-center shrink-0">
        {!capturedImage ? (
          <>
            <button
              type="button"
              onClick={toggleCamera}
              aria-label="Switch camera"
              className="w-12 h-12 glass-lite glass-press rounded-full flex items-center justify-center text-[#F2F2F0] cursor-pointer"
            >
              <RefreshCw size={20} />
            </button>
            <button
              type="button"
              onClick={capturePhoto}
              aria-label="Capture photo"
              className="w-16 h-16 glass-primary-cta glass-press rounded-full flex items-center justify-center cursor-pointer"
            >
              <CameraIcon size={24} className="text-[#0E0F10]" />
            </button>
            <div className="w-12" />
          </>
        ) : (
          <div className="flex flex-col gap-3 w-full max-w-md">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setCapturedImage(null)}
                className={UI_TOKENS.secondaryBtnNested}
              >
                <RefreshCw size={16} />
                Retake
              </button>
              <button
                type="button"
                onClick={downloadPhoto}
                className={UI_TOKENS.secondaryBtnNested}
              >
                <Download size={16} />
                Save
              </button>
              <button
                type="button"
                onClick={sharePhoto}
                className={UI_TOKENS.secondaryBtnNested}
              >
                <Share2 size={16} />
                Share
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className={cn(UI_TOKENS.primaryBtn, 'w-full')}
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
