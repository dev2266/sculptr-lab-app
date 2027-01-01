import React, { useState } from 'react';
import { Camera, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { updateProfile } from 'firebase/auth';
import { useToast } from '../../contexts/ToastContext';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { cn } from '../../lib/utils';
import { UI_TOKENS } from '../../lib/uiTokens';

interface ProfileEditorProps {
  onClose: () => void;
}

export const ProfileEditor: React.FC<ProfileEditorProps> = ({ onClose }) => {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  const [loading, setLoading] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const { showToast } = useToast();

  const handlePhoto = async () => {
    try {
      setPhotoLoading(true);
      const image = await CapCamera.getPhoto({
        quality: 90,
        allowEditing: true,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt,
      });

      if (image.dataUrl) {
        setPhotoURL(image.dataUrl);
        showToast('Photo updated', 'success');
      }
    } catch (error: any) {
      if (error.message !== 'User cancelled photos app') {
        showToast('Failed to capture photo', 'error');
      }
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await updateProfile(user, {
        displayName,
        photoURL: photoURL || null,
      });
      showToast('Profile saved', 'success');
      onClose();
    } catch {
      showToast('Failed to update profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="px-4 md:px-6 pt-3 pb-[max(env(safe-area-inset-bottom),16px)] flex flex-col max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto w-full min-h-full">
      <div className="flex-1 space-y-3">
        <div className="flex flex-col items-center">
          <div className="relative">
            <div className={cn(UI_TOKENS.card, 'w-20 h-20 sm:w-28 sm:h-28 flex items-center justify-center text-[#E8964F] font-semibold text-[1.25rem] sm:text-[1.375rem] overflow-hidden')}>
              {photoURL ? (
                <img
                  src={photoURL}
                  alt="Profile"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                displayName[0] || 'U'
              )}
              {photoLoading && (
                <div className="absolute inset-0 bg-[#0E0F10]/70 flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-white/20 border-t-[#C87533] rounded-full animate-spin" />
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handlePhoto}
              disabled={photoLoading}
              aria-label="Change photo"
              className="absolute -bottom-1.5 -right-1.5 sm:-bottom-2 sm:-right-2 w-[40px] h-[40px] sm:w-[44px] sm:h-[44px] flex items-center justify-center glass-primary-cta glass-press rounded-full disabled:opacity-40 cursor-pointer"
            >
              <Camera size={18} className="sm:w-[20px] sm:h-[20px]" />
            </button>
          </div>
          <span className="mt-3 text-[0.8125rem] text-[#AEB4BD]">Profile photo</span>
        </div>

        <div className="space-y-1.5">
          <label className="text-[0.8125rem] font-medium text-[#AEB4BD]">Display name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className={cn(UI_TOKENS.input, 'w-full font-medium')}
            placeholder="Your name"
          />
        </div>
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className={cn(UI_TOKENS.primaryBtn, 'w-full')}
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-[#0E0F10]/20 border-t-[#0E0F10] rounded-full animate-spin" />
          ) : (
            <>
              <Save size={16} />
              Save changes
            </>
          )}
        </button>
      </div>
    </div>
  );
};
