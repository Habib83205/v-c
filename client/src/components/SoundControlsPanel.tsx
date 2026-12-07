import { useEffect, useState } from 'react';
import { Music, SlidersHorizontal, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { soundEngine, type AudioSettings } from '../utils/sound';

interface SoundControlsPanelProps {
  compact?: boolean;
}

export function SoundControlsPanel({ compact = false }: SoundControlsPanelProps) {
  const [audio, setAudio] = useState<AudioSettings>(() => soundEngine.getSettings());

  useEffect(() => {
    return soundEngine.subscribe(setAudio);
  }, []);

  return (
    <div className={compact ? 'space-y-3.5' : 'space-y-5'}>
      {!compact && (
        <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[#E4E4E7]">
          <div>
            <h2 className="font-display font-extrabold text-xl text-[#18181B] flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-[#FF5A36]" strokeWidth={2.5} />
              <span>Sound &amp; Volume Controls</span>
            </h2>
            <p className="text-xs text-[#52525B] mt-0.5">
              সাবটল ব্যাকগ্রাউন্ড মিউজিক আর কমেডি SFX ভলিউম নিজের মতো অ্যাডজাস্ট করো—সব অটো সেভ থাকে।
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.setMasterVolume(85);
              soundEngine.setSfxVolume(85);
              soundEngine.setBgmVolume(25);
              soundEngine.setEnabled(true);
              soundEngine.setBgmEnabled(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-[#FFFBF2] border-2 border-[#18181B] font-mono text-[11px] font-bold text-[#18181B] hover:bg-[#FFC93C] cursor-pointer shrink-0"
          >
            Reset Default
          </button>
        </div>
      )}

      {/* 1. Master Volume */}
      <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 font-display font-extrabold text-sm text-[#18181B]">
            {audio.masterVolume > 0 ? (
              <Volume2 className="w-4 h-4 text-[#18181B]" strokeWidth={2.5} />
            ) : (
              <VolumeX className="w-4 h-4 text-[#E11D48]" strokeWidth={2.5} />
            )}
            <span>Master Volume</span>
          </span>
          <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-[#18181B] text-[#FFC93C]">
            {audio.masterVolume}%
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={audio.masterVolume}
          onChange={(e) => soundEngine.setMasterVolume(Number(e.target.value))}
          aria-label="Master Volume"
          className="w-full h-2.5 rounded-lg appearance-none cursor-pointer accent-[#18181B] bg-[#E4E4E7]"
        />
      </div>

      {/* 2. Subtle Background Music (BGM) */}
      <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Music className="w-4 h-4 text-[#8B5CF6]" strokeWidth={2.5} />
            <div>
              <span className="font-display font-extrabold text-sm text-[#18181B] block leading-tight">
                Background Ambience
              </span>
              {!compact && (
                <span className="text-[11px] text-[#71717A]">
                  Subtle continuous lo-fi studio pad
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-extrabold text-[#52525B]">
              {audio.bgmEnabled ? `${audio.bgmVolume}%` : 'OFF'}
            </span>
            <button
              type="button"
              onClick={() => soundEngine.setBgmEnabled(!audio.bgmEnabled)}
              className={`px-2.5 py-1 rounded-lg border-2 border-[#18181B] font-mono text-[10px] font-black cursor-pointer transition-colors ${
                audio.bgmEnabled
                  ? 'bg-[#D6F7F3] text-[#18181B]'
                  : 'bg-[#F4F4F5] text-[#71717A]'
              }`}
            >
              {audio.bgmEnabled ? 'ON' : 'MUTED'}
            </button>
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          value={audio.bgmEnabled ? audio.bgmVolume : 0}
          onChange={(e) => soundEngine.setBgmVolume(Number(e.target.value))}
          aria-label="Background Music Volume"
          className="w-full h-2.5 rounded-lg appearance-none cursor-pointer accent-[#8B5CF6] bg-[#E4E4E7]"
        />
      </div>

      {/* 3. Comedy Sound Effects (SFX) */}
      <div className="rounded-2xl bg-[#FFFBF2] border-2 border-[#18181B] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#FF5A36]" strokeWidth={2.5} />
            <div>
              <span className="font-display font-extrabold text-sm text-[#18181B] block leading-tight">
                Comedy SFX
              </span>
              {!compact && (
                <span className="text-[11px] text-[#71717A]">
                  Haha laugh, Vine boom, slap, clicks &amp; roast cues
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-extrabold text-[#52525B]">
              {audio.soundEnabled ? `${audio.sfxVolume}%` : 'OFF'}
            </span>
            <button
              type="button"
              onClick={() => soundEngine.setEnabled(!audio.soundEnabled)}
              className={`px-2.5 py-1 rounded-lg border-2 border-[#18181B] font-mono text-[10px] font-black cursor-pointer transition-colors ${
                audio.soundEnabled
                  ? 'bg-[#FFC93C] text-[#18181B]'
                  : 'bg-[#FFE4E6] text-[#E11D48]'
              }`}
            >
              {audio.soundEnabled ? 'ON' : 'MUTED'}
            </button>
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          value={audio.soundEnabled ? audio.sfxVolume : 0}
          onChange={(e) => soundEngine.setSfxVolume(Number(e.target.value))}
          aria-label="Comedy SFX Volume"
          className="w-full h-2.5 rounded-lg appearance-none cursor-pointer accent-[#FF5A36] bg-[#E4E4E7]"
        />

        {/* Quick Live Sound Preview Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => soundEngine.playClip('haha', 1.0, 0, true)}
            className="px-2.5 py-1 rounded-lg bg-white border-[1.5px] border-[#18181B] hover:bg-[#FFC93C] font-mono text-[10px] font-extrabold text-[#18181B] cursor-pointer"
          >
            ▶ Test HAHA
          </button>
          <button
            type="button"
            onClick={() => soundEngine.playClip('vine_boom', 0.95, 0, true)}
            className="px-2.5 py-1 rounded-lg bg-white border-[1.5px] border-[#18181B] hover:bg-[#D6F7F3] font-mono text-[10px] font-extrabold text-[#18181B] cursor-pointer"
          >
            ▶ Test Boom
          </button>
          <button
            type="button"
            onClick={() => soundEngine.playClip('ding', 0.9)}
            className="px-2.5 py-1 rounded-lg bg-white border-[1.5px] border-[#18181B] hover:bg-[#ECFCCB] font-mono text-[10px] font-extrabold text-[#18181B] cursor-pointer"
          >
            ▶ Test Chime
          </button>
        </div>
      </div>
    </div>
  );
}
