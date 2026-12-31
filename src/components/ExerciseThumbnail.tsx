import React, { useEffect, useRef, useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { Exercise } from '../types';
import { EXERCISE_MEDIA } from '../lib/exerciseMedia';
import { cn } from '../lib/utils';

export interface ExerciseThumbnailProps {
  exercise: Pick<Exercise, 'id' | 'name' | 'category' | 'isCustom' | 'customAnatomyImage'>;
  customImage?: string;
  src?: string;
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
        'relative w-[56px] h-[56px] min-w-[56px] min-h-[56px] max-w-[56px] max-h-[56px] aspect-square shrink-0 rounded-[12px] overflow-hidden bg-[#1C1E22] border border-[#26282C] select-none box-border',
        className
      )}
    >
      {/* Non-black immediate placeholder rendered underneath */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-[#1C1E22]"
      >
        <Dumbbell
          size={13}
          className={exercise.isCustom ? 'text-[#C87533]' : 'text-[#9A9DA3]'}
        />
        <span className="text-[11px] font-semibold tracking-tight leading-none text-[#E5E5E5]">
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
