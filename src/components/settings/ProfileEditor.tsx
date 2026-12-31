import React, { useState } from 'react';
import { Camera, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { updateProfile } from 'firebase/auth';
import { useToast } from '../../contexts/ToastContext';
import { Camera as CapCamera, CameraResultType, CameraSource } from '@capacitor/camera';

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
            <div className="w-28 h-28 rounded-[16px] bg-[#17181A] border border-[#26282C] flex items-center justify-center text-[#C87533] font-semibold text-[1.375rem] overflow-hidden">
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
                  <div className="w-6 h-6 border-2 border-[#26282C] border-t-[#C87533] rounded-full animate-spin" />
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handlePhoto}
              disabled={photoLoading}
              aria-label="Change photo"
              className="absolute -bottom-2 -right-2 w-[44px] h-[44px] flex items-center justify-center bg-[#C87533] text-[#0E0F10] rounded-full border border-[#0E0F10] disabled:opacity-40"
            >
              <Camera size={20} />
            </button>
          </div>
          <span className="mt-3 text-[0.8125rem] text-[#B5B5B5]">Profile photo</span>
        </div>

        <div className="space-y-1.5">
          <label className="text-[0.8125rem] font-medium text-[#B5B5B5]">Display name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full h-[48px] px-4 bg-[#17181A] border border-[#26282C] rounded-[12px] focus:border-[#C87533] focus:outline-none text-[0.9375rem] font-medium text-[#F2F2F0] placeholder:text-[#B5B5B5]"
            placeholder="Your name"
          />
        </div>
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className="w-full h-[48px] bg-[#C87533] text-[#0E0F10] rounded-[12px] font-semibold text-[0.9375rem] flex items-center justify-center gap-2 disabled:opacity-40 transition-colors"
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
