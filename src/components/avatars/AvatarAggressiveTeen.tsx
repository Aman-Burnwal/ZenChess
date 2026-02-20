/**
 * AvatarAggressiveTeen — spiky-haired, angry, forward-leaning attacker
 * Hot coral / electric yellow palette, sharp angular forms
 */
import React from 'react';
import Svg, {
  Circle,
  Ellipse,
  Path,
  Polygon,
  Line,
  G,
} from 'react-native-svg';


interface Props {
  size: number;
}

export const AvatarAggressiveTeen: React.FC<Props> = ({ size }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Background */}
      <Circle cx="50" cy="50" r="48" fill="#2D3142" stroke="#FF6B6B" strokeWidth="2.5" />

      {/* Spiky hair — jagged upward points */}
      <Polygon points="50,4 45,20 40,6 37,22 30,8 32,26 24,14 28,30 22,22" fill="#FF6B6B" />
      <Polygon points="50,4 55,20 60,6 63,22 70,8 68,26 76,14 72,30 78,22" fill="#FF6B6B" />
      <Polygon points="42,4 50,14 58,4 60,18 50,10 40,18Z" fill="#FF8E53" />

      {/* Face angled slightly forward — tilted oval */}
      <Ellipse cx="50" cy="58" rx="25" ry="26" fill="#F4C17A" />

      {/* Angry furrowed brows — sharp V-shape */}
      <Path d="M30 44 L44 50" stroke="#3D2B1F" strokeWidth="3.5" strokeLinecap="round" />
      <Path d="M70 44 L56 50" stroke="#3D2B1F" strokeWidth="3.5" strokeLinecap="round" />
      {/* Brow ridge */}
      <Path d="M30 44 Q37 40 44 50" fill="none" stroke="#3D2B1F" strokeWidth="2" strokeLinecap="round" />
      <Path d="M70 44 Q63 40 56 50" fill="none" stroke="#3D2B1F" strokeWidth="2" strokeLinecap="round" />

      {/* Eyes — narrow angry slits */}
      <Ellipse cx="40" cy="54" rx="6" ry="4" fill="white" />
      <Ellipse cx="40" cy="55" rx="4" ry="3" fill="#C0392B" />
      <Circle cx="40" cy="54.5" r="1.5" fill="#1A0A00" />
      <Circle cx="41.2" cy="53.5" r="0.8" fill="white" />

      <Ellipse cx="60" cy="54" rx="6" ry="4" fill="white" />
      <Ellipse cx="60" cy="55" rx="4" ry="3" fill="#C0392B" />
      <Circle cx="60" cy="54.5" r="1.5" fill="#1A0A00" />
      <Circle cx="61.2" cy="53.5" r="0.8" fill="white" />

      {/* Nose — sharp angular */}
      <Path d="M47 60 L50 65 L53 60" fill="none" stroke="#C4956A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {/* Gritted-teeth grin */}
      <Path d="M36 74 Q50 80 64 74" fill="#E8A87C" stroke="#3D2B1F" strokeWidth="1.5" />
      {/* Teeth */}
      <Path d="M38 74 Q50 79 62 74 L62 77 Q50 82 38 77Z" fill="white" stroke="#DDD" strokeWidth="0.5" />
      <Line x1="44" y1="74" x2="44" y2="77" stroke="#CCC" strokeWidth="0.8" />
      <Line x1="50" y1="75" x2="50" y2="78" stroke="#CCC" strokeWidth="0.8" />
      <Line x1="56" y1="74" x2="56" y2="77" stroke="#CCC" strokeWidth="0.8" />

      {/* Collar / hoodie */}
      <Path d="M28 82 Q35 78 50 80 Q65 78 72 82 L78 100 L22 100Z" fill="#FF6B6B" />
      <Path d="M44 80 L50 92 L56 80" fill="#C0392B" />

      {/* Knight piece held up — right side */}
      <G transform="translate(68, 54) rotate(-20)">
        {/* Stick */}
        <Path d="M0 0 L0 22" stroke="#FFE66D" strokeWidth="3" strokeLinecap="round" />
        {/* Knight head shape */}
        <Path d="M-5 0 Q-7 -8 -3 -12 Q0 -16 4 -12 Q8 -8 5 0Z" fill="#FFE66D" stroke="#CC9900" strokeWidth="1" />
        <Circle cx="0.5" cy="-7" r="1.5" fill="#2D3142" />
      </G>

      {/* Ears */}
      <Ellipse cx="25" cy="58" rx="4" ry="5" fill="#F4C17A" stroke="#D4956A" strokeWidth="1" />
      <Ellipse cx="75" cy="58" rx="4" ry="5" fill="#F4C17A" stroke="#D4956A" strokeWidth="1" />

      {/* Anger sparks */}
      <Path d="M16 32 L20 36 L14 38 L20 38 L16 44" stroke="#FFE66D" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M82 28 L86 34 L80 36" stroke="#FF6B6B" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </Svg>
  );
};
