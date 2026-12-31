import React from 'react';
import { Database, Cloud, Download, Trash2, Shield, Smartphone } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface PrivacyPageProps {
  onBack: () => void;
}

export const PrivacyPage: React.FC<PrivacyPageProps> = ({ onBack }) => {
  const { isGuest, user } = useAuth();

  return (
    <div className="px-4 md:px-6 pt-3 pb-6 flex flex-col gap-3 max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto w-full">
      <div className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2">
        <div className="flex items-center gap-2.5">
          <Shield size={18} className="text-[#C87533] shrink-0" />
          <h3 className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-[#F2F2F0]">
            Privacy overview
          </h3>
        </div>
        <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
          Sculptr Lab is built to work locally on your device. This page explains exactly what is
          stored in your browser, what syncs when you sign in, and how export and deletion work in
          this build.
        </p>
        <p className="text-[0.75rem] text-[#B5B5B5]">
          Current session:{' '}
          <span className="text-[#F2F2F0] font-medium">
            {isGuest || !user ? 'Guest mode (local only)' : `Signed in as ${user.email || 'Google account'}`}
          </span>
        </p>
      </div>

      <section className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Database size={16} className="text-[#C87533] shrink-0" />
          <h4 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Stored locally on this device</h4>
        </div>
        <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
          Your browser saves app records in local IndexedDB storage (database{' '}
          <span className="text-[#F2F2F0]">elite-growth-db</span>):
        </p>
        <ul className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed space-y-1 pl-4 list-disc">
          <li>Workouts and logged sets (<span className="text-[#F2F2F0]">workouts</span>)</li>
          <li>Nutrition entries (<span className="text-[#F2F2F0]">nutrition</span>)</li>
          <li>Recovery logs (<span className="text-[#F2F2F0]">recovery</span>) and body measurements (<span className="text-[#F2F2F0]">body_measurements</span>)</li>
          <li>Check-in photos (<span className="text-[#F2F2F0]">pump_images</span>) and custom exercise images (<span className="text-[#F2F2F0]">custom_assets</span>)</li>
          <li>Custom foods (<span className="text-[#F2F2F0]">custom_foods</span>), custom exercises (<span className="text-[#F2F2F0]">custom_exercises</span>), and progression targets (<span className="text-[#F2F2F0]">targets</span>)</li>
          <li>Preferences/settings (<span className="text-[#F2F2F0]">settings</span>) and quick-log frequency (<span className="text-[#F2F2F0]">frequency</span>)</li>
        </ul>
        <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
          Most IndexedDB stores above (all except <span className="text-[#F2F2F0]">frequency</span>)
          are encrypted with AES-GCM 256 using a random key kept in your browser&apos;s{' '}
          <span className="text-[#F2F2F0]">localStorage</span>. Active session drafts, split/day
          selections, timers, reminder schedule metadata, and custom exercise cache are stored
          unencrypted in <span className="text-[#F2F2F0]">localStorage</span> and{' '}
          <span className="text-[#F2F2F0]">sessionStorage</span>. Because the local encryption key
          lives in the same browser profile, local encryption only obscures stored entries from
          casual inspection and does not protect against someone who has full access to your device
          or browser.
        </p>
      </section>

      <section className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Cloud size={16} className="text-[#C87533] shrink-0" />
          <h4 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Guest mode vs signed-in sync</h4>
        </div>
        <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
          <span className="text-[#F2F2F0] font-medium">Guest mode:</span> Data stays strictly local
          on this device. Nothing is uploaded to or synced with Firebase Firestore.
        </p>
        <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
          <span className="text-[#F2F2F0] font-medium">Signed in with Google:</span> Authentication
          uses Firebase Auth. When you save or delete supported records while signed in, Sculptr Lab
          syncs these collections to your user path in Cloud Firestore:{' '}
          <span className="text-[#F2F2F0]">workouts</span>,{' '}
          <span className="text-[#F2F2F0]">nutrition</span>,{' '}
          <span className="text-[#F2F2F0]">recovery</span>,{' '}
          <span className="text-[#F2F2F0]">settings</span>,{' '}
          <span className="text-[#F2F2F0]">custom_foods</span>,{' '}
          <span className="text-[#F2F2F0]">custom_exercises</span>, and{' '}
          <span className="text-[#F2F2F0]">body_measurements</span>. On sign-in, existing cloud
          copies of those collections are downloaded to this device.
        </p>
        <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
          Cloud Firestore records are stored as standard account-scoped documents (not encrypted
          with your local browser key). Check-in photos (<span className="text-[#F2F2F0]">pump_images</span>),
          custom exercise images (<span className="text-[#F2F2F0]">custom_assets</span>),{' '}
          <span className="text-[#F2F2F0]">targets</span>, <span className="text-[#F2F2F0]">frequency</span>,
          and in-progress workout drafts are kept locally only and are not synced to Firestore.
        </p>
      </section>

      <section className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Smartphone size={16} className="text-[#C87533] shrink-0" />
          <h4 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Health Connect</h4>
        </div>
        <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
          Health Connect is not connected in this web/PWA build. No health data is currently read
          from or written to Health Connect.
        </p>
      </section>

      <section className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Download size={16} className="text-[#C87533] shrink-0" />
          <h4 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Exporting your data</h4>
        </div>
        <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
          From Settings, tap <span className="text-[#F2F2F0]">Export all data (JSON)</span> to
          download a complete, unencrypted JSON backup containing all 11 local data stores listed
          above so you can keep a copy or restore it later via{' '}
          <span className="text-[#F2F2F0]">Import backup (JSON)</span>. Keep exported files safe
          because they are plain JSON.
        </p>
      </section>

      <section className="rounded-[16px] bg-[#17181A] border border-[#26282C] p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Trash2 size={16} className="text-[#C87533] shrink-0" />
          <h4 className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Deleting your data</h4>
        </div>
        <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
          From Settings, <span className="text-[#F2F2F0]">Delete all local data</span> requires
          typing <span className="text-[#F2F2F0] font-semibold">DELETE</span> to confirm. It erases
          all 11 local IndexedDB stores (including check-in photos, custom images, and settings),
          the app&apos;s local encryption key, app keys in{' '}
          <span className="text-[#F2F2F0]">localStorage</span> and{' '}
          <span className="text-[#F2F2F0]">sessionStorage</span>, and this app&apos;s browser Cache
          Storage entries.
        </p>
        <p className="text-[0.8125rem] text-[#B5B5B5] leading-relaxed">
          <span className="text-[#F2F2F0] font-medium">Limitation for signed-in accounts:</span>{' '}
          Deleting all local data does <span className="text-[#F2F2F0]">not</span> delete records
          already synced to Cloud Firestore under a signed-in Google account, and does not delete
          your Google/Firebase Auth account. If you sign in again later, synced cloud records will
          be pulled back onto this device unless removed individually inside the app while signed in
          or by deleting the account&apos;s cloud data separately.
        </p>
      </section>

      <button
        type="button"
        onClick={onBack}
        className="w-full h-[48px] rounded-[12px] bg-[#17181A] border border-[#26282C] text-[0.9375rem] font-semibold text-[#F2F2F0]"
      >
        Back to settings
      </button>
    </div>
  );
};
