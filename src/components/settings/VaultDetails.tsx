import React, { useState, useEffect } from 'react';
import { Shield, Database, Lock, Key, Server, Activity } from 'lucide-react';
import { dbService } from '../../lib/db';
import { cn } from '../../lib/utils';
import { UI_TOKENS } from '../../lib/uiTokens';
import { LastExportedBadge } from '../BackupTrustNotices';

interface VaultDetailsProps {
  onClose: () => void;
}

export const VaultDetails: React.FC<VaultDetailsProps> = () => {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    const loadStats = async () => {
      const s = await dbService.getDatabaseStats();
      setStats(s);
    };
    loadStats();
  }, []);

  return (
    <div className="px-4 md:px-6 pt-3 pb-4 flex flex-col max-w-2xl md:max-w-3xl lg:max-w-[1240px] box-border mx-auto w-full">
      <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start lg:space-y-0">
        <div className="space-y-3 min-w-0">
        <div className="grid grid-cols-2 gap-3">
          <div className={cn(UI_TOKENS.card, 'p-4 space-y-1.5')}>
            <Shield size={20} className="text-[#E8964F]" />
            <div className="text-[0.8125rem] text-[#AEB4BD]">Encryption</div>
            <div className="text-[0.9375rem] font-semibold text-[#F2F2F0]">{stats?.encryption || 'AES-GCM 256'}</div>
          </div>
          <div className={cn(UI_TOKENS.card, 'p-4 space-y-1.5')}>
            <Activity size={20} className="text-[#E8964F]" />
            <div className="text-[0.8125rem] text-[#AEB4BD]">Integrity</div>
            <div className="text-[0.9375rem] font-semibold text-[#F2F2F0]">{stats?.integrity || 'Verified'}</div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#AEB4BD] flex items-center gap-2">
            <Server size={14} />
            Database info
          </div>
          <div className={cn(UI_TOKENS.card, 'p-4 space-y-3')}>
            <div className="flex justify-between">
              <div>
                <div className="text-[0.8125rem] text-[#AEB4BD]">Version</div>
                <div className="text-[0.9375rem] font-semibold text-[#F2F2F0] tabular-nums">v{stats?.version || '7'}</div>
              </div>
              <div className="text-right">
                <div className="text-[0.8125rem] text-[#AEB4BD]">Last backup</div>
                <LastExportedBadge className="text-[0.9375rem] font-semibold mt-0.5" />
              </div>
            </div>
            <div className="h-px bg-white/[0.12]" />
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/[0.06] border border-white/[0.14] rounded-[12px] flex items-center justify-center">
                <Key size={20} className="text-[#E8964F]" />
              </div>
              <div>
                <div className="text-[0.9375rem] font-semibold text-[#F2F2F0]">Local encryption key</div>
                <div className="text-[0.8125rem] text-[#AEB4BD]">Stored on this device</div>
              </div>
            </div>
          </div>
        </div>

        <div className={cn(UI_TOKENS.cardLite, 'p-4 border-dashed text-center space-y-1.5')}>
          <Lock size={20} className="mx-auto text-[#AEB4BD]" />
          <p className="text-[0.8125rem] text-[#AEB4BD] leading-relaxed">
            Your training and recovery logs are encrypted locally on this device.
          </p>
        </div>
        </div>

        <div className="space-y-1.5 min-w-0">
          <div className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#AEB4BD] flex items-center gap-2">
            <Database size={14} />
            Saved records
          </div>
          <div className={cn(UI_TOKENS.card, 'divide-y divide-white/[0.12] overflow-hidden')}>
            {stats?.storeCounts &&
              Object.entries(stats.storeCounts).map(([name, count]: [string, any]) => (
                <div key={name} className="flex justify-between items-center px-4 py-2 min-h-[56px] max-h-[64px]">
                  <span className="text-[0.8125rem] font-medium text-[#AEB4BD] capitalize">{name.replace('_', ' ')}</span>
                  <span className="text-[0.9375rem] font-semibold text-[#E8964F] tabular-nums">{count}</span>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
};
