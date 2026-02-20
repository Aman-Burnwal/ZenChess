import React from 'react';
import Svg, {Path} from 'react-native-svg';

interface PieceProps {
  size: number;
  color: string;
}

export const WhiteRook: React.FC<PieceProps> = ({size, color}) => (
  <Svg width={size} height={size} viewBox="0 0 45 45">
    <Path
      fill={color}
      d="M9 39h27v-3H9v3zm3-5h21v2H12v-2zm6-7v-4h9v4h-9zm-1.5-6c-.8 0-1.5.7-1.5 1.5s.7 1.5 1.5 1.5 1.5-.7 1.5-1.5-.7-1.5-1.5-1.5zm3-3v-2h9v2h-9zm1.5-4c-1.4 0-2.5 1.1-2.5 2.5s1.1 2.5 2.5 2.5 2.5-1.1 2.5-2.5-1.1-2.5-2.5-2.5zM12 37h21v-5H12v5z"
    />
  </Svg>
);
