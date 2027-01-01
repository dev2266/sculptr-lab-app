import React, { useEffect, useRef, useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { Exercise } from '../types';
import { EXERCISE_MEDIA } from '../lib/exerciseMedia';
import { cn } from '../lib/utils';

export interface ExerciseThumbnailProps {
  exercise: Pick<Exercise, 'id' | 'name' | 'category' | 'isCustom' | 'customAnatomyImage'>;
  customImage?: string;
  src?: string;
  size?: 'md' | 'lg';
  className?: string;
}

function getExerciseInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'EX';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] || ''}${words[1][0] || ''}`.toUpperCase();
}

export const ExerciseThumbnail: React.FC<ExerciseThumbnailProps> = ({
  exercise,
  customImage,
  src,
  size = 'md',
  className,
}) => {
  const resolvedSrc =
    src ??
    customImage ??
    (exercise.id !== 'lateral-raise' ? exercise.customAnatomyImage : undefined) ??
    EXERCISE_MEDIA[exercise.id]?.muscleImage;

  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    const img = imgRef.current;
    if (resolvedSrc && img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [resolvedSrc]);

  const initials = getExerciseInitials(exercise.name);

  return (
    <div
      className={cn(
        'relative aspect-square shrink-0 rounded-[14px] overflow-hidden bg-[#17171c] border border-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] select-none box-border',
        size === 'lg'
          ? 'w-[52px] h-[52px] min-w-[52px] min-h-[52px] max-w-[52px] max-h-[52px] sm:w-[64px] sm:h-[64px] sm:min-w-[64px] sm:min-h-[64px] sm:max-w-[64px] sm:max-h-[64px]'
          : 'w-[44px] h-[44px] min-w-[44px] min-h-[44px] max-w-[44px] max-h-[44px] sm:w-[56px] sm:h-[56px] sm:min-w-[56px] sm:min-h-[56px] sm:max-w-[56px] sm:max-h-[56px]',
        className
      )}
    >
      {/* Non-black immediate placeholder rendered underneath */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-[#17171c]"
      >
        <Dumbbell
          size={13}
          className={exercise.isCustom ? 'text-[#E8964F]' : 'text-[#AEB4BD]'}
        />
        <span className="text-[12px] font-semibold tracking-tight leading-none text-[#F2F2F0]">
          {initials}
        </span>
      </div>

      {resolvedSrc && !failed && (
        <img
          ref={imgRef}
          src={resolvedSrc}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn(
            'absolute inset-0 w-full h-full object-cover transition-opacity duration-150 ease-out motion-reduce:transition-none',
            loaded ? 'opacity-100' : 'opacity-0'
          )}
        />
      )}
    </div>
  );
};
