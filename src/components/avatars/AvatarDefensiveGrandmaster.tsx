/**
 * AvatarDefensiveGrandmaster — serene elder with long beard, round glasses, hands folded
 * Navy / deep teal / gold palette, calm and immovable
 */
import React from 'react';
import Svg, {
  Circle,
  Ellipse,
  Path,
  Rect,
  G,
} from 'react-native-svg';

interface Props {
  size: number;
}

export const AvatarDefensiveGrandmaster: React.FC<Props> = ({ size }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Background */}
      <Circle cx="50" cy="50" r="48" fill="#1A2744" stroke="#4ECDC4" strokeWidth="2.5" />

      {/* Hair — receded, white wisps */}
      <Path d="M26 46 Q24 30 34 24 Q40 20 50 20 Q60 20 66 24 Q76 30 74 46" fill="#E8E0D4" />
      {/* Receding bald top */}
      <Ellipse cx="50" cy="30" rx="18" ry="12" fill="#D4BFA0" />

      {/* Face — wise and weathered */}
      <Ellipse cx="50" cy="56" rx="24" ry="27" fill="#D4A878" />

      {/* Forehead wrinkles */}
      <Path d="M36 38 Q43 35 50 36 Q57 35 64 38" fill="none" stroke="#B8895A" strokeWidth="0.8" opacity="0.7" />
      <Path d="M38 42 Q44 39 50 40 Q56 39 62 42" fill="none" stroke="#B8895A" strokeWidth="0.7" opacity="0.5" />

      {/* Bushy eyebrows — grey */}
      <Path d="M30 46 Q38 42 46 45" fill="none" stroke="#B0A898" strokeWidth="4" strokeLinecap="round" />
      <Path d="M54 45 Q62 42 70 46" fill="none" stroke="#B0A898" strokeWidth="4" strokeLinecap="round" />

      {/* Round glasses */}
      {/* Left lens */}
      <Circle cx="38" cy="53" r="8" fill="none" stroke="#FFD700" strokeWidth="2" />
      <Circle cx="38" cy="53" r="7.2" fill="#4ECDC4" opacity="0.12" />
      {/* Right lens */}
      <Circle cx="62" cy="53" r="8" fill="none" stroke="#FFD700" strokeWidth="2" />
      <Circle cx="62" cy="53" r="7.2" fill="#4ECDC4" opacity="0.12" />
      {/* Bridge */}
      <Path d="M46 53 L54 53" stroke="#FFD700" strokeWidth="2" strokeLinecap="round" />
      {/* Temple arms */}
      <Path d="M30 51 L24 50" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" />
      <Path d="M70 51 L76 50" stroke="#FFD700" strokeWidth="1.5" strokeLinecap="round" />

      {/* Eyes — calm, half-lidded */}
      <Ellipse cx="38" cy="53" rx="4" ry="3" fill="#2C3E50" />
      <Ellipse cx="38" cy="53" rx="3" ry="2" fill="#1A252F" />
      <Circle cx="39" cy="52.2" r="0.9" fill="white" />
      {/* Upper lid drooping slightly */}
      <Path d="M33 51 Q38 49 43 51" fill="#D4A878" />

      <Ellipse cx="62" cy="53" rx="4" ry="3" fill="#2C3E50" />
      <Ellipse cx="62" cy="53" rx="3" ry="2" fill="#1A252F" />
      <Circle cx="63" cy="52.2" r="0.9" fill="white" />
      <Path d="M57 51 Q62 49 67 51" fill="#D4A878" />

      {/* Nose — prominent elder nose */}
      <Path d="M46 60 Q50 68 54 60" fill="none" stroke="#B8895A" strokeWidth="2" strokeLinecap="round" />
      <Ellipse cx="50" cy="64" rx="3.5" ry="2.5" fill="#C4956A" opacity="0.6" />

      {/* Serene slight smile */}
      <Path d="M40 74 Q50 80 60 74" fill="none" stroke="#8B6340" strokeWidth="2" strokeLinecap="round" />

      {/* Long white beard */}
      <Path d="M28 75 Q26 85 30 95 Q38 105 50 98 Q62 105 70 95 Q74 85 72 75 Q62 72 50 74 Q38 72 28 75Z" fill="#E8E0D4" />
      {/* Beard shading lines */}
      <Path d="M36 80 Q38 90 40 96" fill="none" stroke="#C8C0B4" strokeWidth="0.8" opacity="0.6" />
      <Path d="M50 78 Q50 90 50 98" fill="none" stroke="#C8C0B4" strokeWidth="0.8" opacity="0.6" />
      <Path d="M64 80 Q62 90 60 96" fill="none" stroke="#C8C0B4" strokeWidth="0.8" opacity="0.6" />
      {/* Moustache */}
      <Path d="M38 72 Q44 76 50 73 Q56 76 62 72" fill="#D4CCBE" stroke="#B0A090" strokeWidth="0.5" />

      {/* Robe collar */}
      <Path d="M26 78 Q36 72 50 74 Q64 72 74 78 L80 100 L20 100Z" fill="#1A3A5C" />
      {/* Robe trim — gold */}
      <Path d="M26 78 Q36 72 50 74 Q64 72 74 78" fill="none" stroke="#FFD700" strokeWidth="2" />
      {/* Centre robe line */}
      <Path d="M50 74 L50 100" stroke="#FFD700" strokeWidth="1.5" opacity="0.6" />

      {/* Folded hands — stylised */}
      <G transform="translate(38, 90)">
        <Ellipse cx="0" cy="0" rx="6" ry="4" fill="#D4A878" transform="rotate(-10)" />
        <Ellipse cx="10" cy="0" rx="6" ry="4" fill="#D4A878" transform="rotate(10)" />
        <Ellipse cx="5" cy="-2" rx="7" ry="3" fill="#C4956A" />
      </G>

      {/* Ears */}
      <Ellipse cx="26" cy="56" rx="3.5" ry="5" fill="#D4A878" stroke="#B8895A" strokeWidth="1" />
      <Ellipse cx="74" cy="56" rx="3.5" ry="5" fill="#D4A878" stroke="#B8895A" strokeWidth="1" />

      {/* Subtle halo / aura — teal ring */}
      <Circle cx="50" cy="22" r="10" fill="none" stroke="#4ECDC4" strokeWidth="1.2" opacity="0.45" strokeDasharray="3 2" />
    </Svg>
  );
};
