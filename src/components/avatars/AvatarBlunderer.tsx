/**
 * AvatarBlunderer — confused amateur face
 * Muted olive/beige palette, wide eyes, question-mark thought bubble, wonky hair
 */
import React from 'react';
import Svg, {
  Circle,
  Ellipse,
  Path,
  Line,
  G,
  Text as SvgText,
} from 'react-native-svg';

interface Props {
  size: number;
}

export const AvatarBlunderer: React.FC<Props> = ({ size }) => {
  const s = size / 100; // scale factor (viewport is 100×100)

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Background circle */}
      <Circle cx="50" cy="50" r="48" fill="#E8F0D0" stroke="#6B8A3A" strokeWidth="2.5" />

      {/* Hair — messy clumps */}
      <Path d="M22 42 Q20 20 38 18 Q30 14 34 10 Q42 8 44 18" fill="#8B7355" />
      <Path d="M78 42 Q80 20 62 18 Q70 14 66 10 Q58 8 56 18" fill="#8B7355" />
      <Path d="M30 28 Q32 12 50 12 Q68 12 70 28" fill="#A0855A" />
      {/* Cowlick */}
      <Path d="M47 12 Q49 4 53 10" fill="none" stroke="#8B7355" strokeWidth="3" strokeLinecap="round" />

      {/* Face */}
      <Ellipse cx="50" cy="55" rx="26" ry="28" fill="#F5DEB3" />

      {/* Left wide eye */}
      <Ellipse cx="38" cy="50" rx="7" ry="8" fill="white" stroke="#333" strokeWidth="1.5" />
      <Circle cx="39.5" cy="51" r="4" fill="#5C3D1E" />
      <Circle cx="41" cy="49.5" r="1.5" fill="white" />
      {/* Right wide eye — slightly crossed */}
      <Ellipse cx="62" cy="50" rx="7" ry="8" fill="white" stroke="#333" strokeWidth="1.5" />
      <Circle cx="60.5" cy="51" r="4" fill="#5C3D1E" />
      <Circle cx="62" cy="49.5" r="1.5" fill="white" />

      {/* Eyebrows — raised in worry */}
      <Path d="M31 40 Q37 36 44 39" fill="none" stroke="#5C3D1E" strokeWidth="2.5" strokeLinecap="round" />
      <Path d="M56 39 Q63 36 69 40" fill="none" stroke="#5C3D1E" strokeWidth="2.5" strokeLinecap="round" />

      {/* Nose */}
      <Path d="M47 57 Q50 62 53 57" fill="none" stroke="#C4956A" strokeWidth="1.5" strokeLinecap="round" />

      {/* Mouth — uncertain wavy smirk */}
      <Path d="M38 68 Q44 72 50 66 Q56 60 62 67" fill="none" stroke="#8B5E3C" strokeWidth="2" strokeLinecap="round" />

      {/* Sweat drop */}
      <Path d="M72 38 Q74 34 76 38 Q76 42 72 38Z" fill="#6AADCC" opacity="0.85" />

      {/* Thought bubble */}
      <Circle cx="79" cy="28" r="2.5" fill="white" stroke="#6B8A3A" strokeWidth="1.2" />
      <Circle cx="84" cy="22" r="3.5" fill="white" stroke="#6B8A3A" strokeWidth="1.2" />
      <Circle cx="80" cy="14" r="8" fill="white" stroke="#6B8A3A" strokeWidth="1.5" />
      <SvgText x="80" y="18" fontSize="10" textAnchor="middle" fill="#6B8A3A" fontWeight="bold">?</SvgText>

      {/* Collar */}
      <Path d="M30 80 Q35 76 50 78 Q65 76 70 80 L75 100 L25 100Z" fill="#A8C66C" />
      <Path d="M45 78 L50 88 L55 78" fill="#8BAF4A" />

      {/* Ears */}
      <Ellipse cx="24" cy="55" rx="4" ry="5" fill="#F5DEB3" stroke="#D4A86A" strokeWidth="1" />
      <Ellipse cx="76" cy="55" rx="4" ry="5" fill="#F5DEB3" stroke="#D4A86A" strokeWidth="1" />
    </Svg>
  );
};
