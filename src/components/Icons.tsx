/** Pictogrammes simples, lisibles sans savoir lire. */
type P = { size?: number; className?: string }
const S = ({ size = 32, className, children, vb = '0 0 48 48' }: P & { children: React.ReactNode; vb?: string }) => (
  <svg width={size} height={size} viewBox={vb} className={className} aria-hidden="true">
    {children}
  </svg>
)

export const SpeakerIcon = (p: P) => (
  <S {...p}>
    <path d="M8 18h8l11-9v30l-11-9H8z" fill="currentColor" />
    <path d="M32 16q5 8 0 16M37 11q9 13 0 26" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
  </S>
)

export const EarIcon = (p: P) => (
  <S {...p}>
    <path
      d="M15 20a10 10 0 0 1 20 0c0 6-6 8-6 14a6 6 0 0 1-11 3"
      stroke="currentColor"
      strokeWidth="4.5"
      fill="none"
      strokeLinecap="round"
    />
    <path d="M21 21a4 4 0 0 1 8 0c0 3-3 3-3 6" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
    <path d="M38 8l4-3M40 16h5M38 24l4 3" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
  </S>
)

export const HomeIcon = (p: P) => (
  <S {...p}>
    <path d="M6 23L24 8l18 15" stroke="currentColor" strokeWidth="4.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 21v19h9V30h6v10h9V21" fill="currentColor" />
  </S>
)

export const BackIcon = (p: P) => (
  <S {...p}>
    <path d="M28 10L14 24l14 14" stroke="currentColor" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </S>
)

export const CheckIcon = (p: P) => (
  <S {...p}>
    <path d="M10 25l9 9 19-20" stroke="currentColor" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </S>
)

export const CrossIcon = (p: P) => (
  <S {...p}>
    <path d="M13 13l22 22M35 13L13 35" stroke="currentColor" strokeWidth="6" fill="none" strokeLinecap="round" />
  </S>
)

export const BackspaceIcon = (p: P) => (
  <S {...p}>
    <path d="M17 10h23a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H17L4 24z" fill="currentColor" />
    <path d="M24 18l12 12M36 18L24 30" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
  </S>
)

export const BroomIcon = (p: P) => (
  <S {...p}>
    <path d="M34 6L22 26" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
    <path d="M14 24l14 8-4 12c-6 0-14-4-18-10z" fill="currentColor" />
    <path d="M12 36l4-4M17 40l3-5" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
  </S>
)

export const BulbIcon = (p: P) => (
  <S {...p}>
    <path d="M24 5a13 13 0 0 0-8 23c2 2 3 4 3 6h10c0-2 1-4 3-6A13 13 0 0 0 24 5z" fill="currentColor" />
    <rect x="18" y="36" width="12" height="4" rx="2" fill="currentColor" />
    <rect x="20" y="41" width="8" height="3.5" rx="1.75" fill="currentColor" />
  </S>
)

export const GearIcon = (p: P) => (
  <S {...p}>
    <path
      d="M21 4h6l1 6 4 2 5-4 4 4-4 5 2 4 6 1v6l-6 1-2 4 4 5-4 4-5-4-4 2-1 6h-6l-1-6-4-2-5 4-4-4 4-5-2-4-6-1v-6l6-1 2-4-4-5 4-4 5 4 4-2z"
      fill="currentColor"
    />
    <circle cx="24" cy="24" r="7" fill="#fff" />
  </S>
)

export const GemIcon = (p: P) => (
  <S {...p}>
    <path d="M14 8h20l9 11-19 23L5 19z" fill="#5BC8E8" />
    <path d="M5 19h38M14 8l10 34M34 8L24 42M14 8l-1 11 11-11 11 11-1-11" stroke="#2C8DB8" strokeWidth="2" fill="none" strokeLinejoin="round" />
    <path d="M14 8h20l9 11H5z" fill="#9BE3F5" opacity="0.6" />
  </S>
)

const STAR_COLORS = { gold: ['#F7C948', '#E0A82E'], blue: ['#5AA9F0', '#2F7FCB'] }
export const StarIcon = ({ filled = true, color = 'gold', ...p }: P & { filled?: boolean; color?: 'gold' | 'blue' }) => (
  <S {...p}>
    <path
      d="M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z"
      fill={filled ? STAR_COLORS[color][0] : '#E5E1D8'}
      stroke={filled ? STAR_COLORS[color][1] : '#CFC9BC'}
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
  </S>
)

export const TrophyIcon = (p: P) => (
  <S {...p}>
    <path d="M14 6h20v12a10 10 0 0 1-20 0z" fill="#F7C948" />
    <path d="M14 10H6c0 8 4 12 9 12M34 10h8c0 8-4 12-9 12" stroke="#E0A82E" strokeWidth="3.5" fill="none" />
    <rect x="21" y="27" width="6" height="8" fill="#E0A82E" />
    <rect x="13" y="35" width="22" height="7" rx="2" fill="#B9852A" />
  </S>
)

export const LockIcon = (p: P) => (
  <S {...p}>
    <path d="M15 21v-6a9 9 0 0 1 18 0v6" stroke="currentColor" strokeWidth="5" fill="none" />
    <rect x="10" y="20" width="28" height="22" rx="5" fill="currentColor" />
    <circle cx="24" cy="30" r="3.5" fill="#fff" />
  </S>
)

export const PlayIcon = (p: P) => (
  <S {...p}>
    <path d="M15 8l26 16-26 16z" fill="currentColor" strokeLinejoin="round" />
  </S>
)

export const ArrowRightIcon = (p: P) => (
  <S {...p}>
    <path d="M8 24h28M24 11l13 13-13 13" stroke="currentColor" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </S>
)

export const PencilIcon = (p: P) => (
  <S {...p}>
    <path d="M32 6l10 10-24 24H8V30z" fill="currentColor" />
    <path d="M8 30l10 10" stroke="#fff" strokeWidth="2.5" />
  </S>
)

/** Deux empreintes de pas : le mode « premier pas ». */
export const StepsIcon = (p: P) => (
  <S {...p}>
    <ellipse cx="16" cy="30" rx="6" ry="9" fill="currentColor" />
    <circle cx="11" cy="18" r="2.4" fill="currentColor" />
    <circle cx="16" cy="16.5" r="2.4" fill="currentColor" />
    <circle cx="21" cy="18" r="2.4" fill="currentColor" />
    <ellipse cx="32" cy="20" rx="6" ry="9" fill="currentColor" />
    <circle cx="27" cy="8" r="2.4" fill="currentColor" />
    <circle cx="32" cy="6.5" r="2.4" fill="currentColor" />
    <circle cx="37" cy="8" r="2.4" fill="currentColor" />
  </S>
)

export const ChestIcon = ({ open = false, ...p }: P & { open?: boolean }) => (
  <S {...p}>
    {open ? (
      <path d="M8 18L12 6h24l4 12z" fill="#B9733A" />
    ) : (
      <path d="M6 20c0-8 6-12 18-12s18 4 18 12z" fill="#C9813F" />
    )}
    <rect x="6" y="20" width="36" height="20" rx="3" fill="#A9652E" />
    <rect x="6" y="19" width="36" height="4" fill="#F7C948" />
    <rect x="21" y="20" width="6" height="8" rx="1.5" fill="#F7C948" />
    {open && <path d="M14 18l4-8 4 6 4-8 4 8 4-6" stroke="#F7C948" strokeWidth="2.5" fill="none" />}
  </S>
)

export const HangerIcon = (p: P) => (
  <S {...p}>
    <path d="M20 12a4 4 0 1 1 6 3.5c-2 1-2 2-2 4" stroke="currentColor" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <path d="M24 20L5 34c-2 2-1 4 2 4h34c3 0 4-2 2-4z" stroke="currentColor" strokeWidth="4" fill="none" strokeLinejoin="round" />
  </S>
)

export const VolumeLowIcon = (p: P) => (
  <S {...p}>
    <path d="M10 18h8l11-9v30l-11-9h-8z" fill="currentColor" />
  </S>
)

export const MusicIcon = ({ off, ...p }: P & { off?: boolean }) => (
  <S {...p}>
    <path d="M18 34V12l20-5v22" stroke="currentColor" strokeWidth="4" fill="none" />
    <ellipse cx="13" cy="35" rx="6" ry="5" fill="currentColor" />
    <ellipse cx="33" cy="30" rx="6" ry="5" fill="currentColor" />
    {off && <path d="M6 6l36 36" stroke="#D9534F" strokeWidth="5" strokeLinecap="round" />}
  </S>
)

export const ParentIcon = (p: P) => (
  <S {...p}>
    <circle cx="17" cy="13" r="6" fill="currentColor" />
    <path d="M6 40c0-10 5-17 11-17s11 7 11 17z" fill="currentColor" />
    <circle cx="34" cy="20" r="4.5" fill="currentColor" />
    <path d="M26 40c0-8 4-13 8-13s8 5 8 13z" fill="currentColor" />
  </S>
)

export const FullscreenIcon = ({ exit, ...p }: P & { exit?: boolean }) => (
  <S {...p}>
    {exit ? (
      <path d="M18 6v12H6M30 6v12h12M18 42V30H6M30 42V30h12" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M6 18V6h12M42 18V6H30M6 30v12h12M42 30v12H30" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    )}
  </S>
)

/** Une page avec des lignes d'écriture : toute la phrase / toute la dictée. */
export const StoryIcon = (p: P) => (
  <S {...p}>
    <rect x="9" y="6" width="30" height="36" rx="4" fill="#fff" stroke="currentColor" strokeWidth="3.5" />
    <path d="M15 16h18M15 23h18M15 30h12" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
  </S>
)

export const MicIcon = ({ off, ...p }: P & { off?: boolean }) => (
  <S {...p}>
    <rect x="17" y="5" width="14" height="24" rx="7" fill="currentColor" />
    <path d="M11 22a13 13 0 0 0 26 0M24 35v7M17 43h14" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
    {off && <path d="M8 8l32 32" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />}
  </S>
)
