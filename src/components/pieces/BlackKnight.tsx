import React from 'react';
import Svg, {Path} from 'react-native-svg';

interface PieceProps {
  size: number;
  color: string;
}

export const BlackKnight: React.FC<PieceProps> = ({size, color}) => (
  <Svg width={size} height={size} viewBox="0 0 45 45">
    <Path
      fill={color}
      d="M10 34c0-2.2 1.8-4 4-4h17c2.2 0 4 1.8 4 4v3H10v-3zm4-2h13c1.1 0 2 .9 2 2v2H12v-2c0-1.1.9-2 2-2zm-2-5c0-1.1.9-2 2-2h11c1.1 0 2 .9 2 2v2H12v-2zm1-4l1-6h5l1 6h-7zm3.5-4c-1.4 0-2.5 1.1-2.5 2.5s1.1 2.5 2.5 2.5 2.5-1.1 2.5-2.5-1.1-2.5-2.5-2.5z"
    />
  </Svg>
);
