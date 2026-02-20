import React from 'react';
import Svg, {Path} from 'react-native-svg';

interface PieceProps {
  size: number;
  color: string;
}

export const BlackKing: React.FC<PieceProps> = ({size, color}) => (
  <Svg width={size} height={size} viewBox="0 0 45 45">
    <Path
      fill={color}
      d="M22.5 9.5l-3-7h6l-3 7zm-3 7v3.5h6V16.5h-6zm0 4.5v4h6v-4h-6zm-1.5 5.5c-.8 0-1.5.7-1.5 1.5s.7 1.5 1.5 1.5 1.5-.7 1.5-1.5-.7-1.5-1.5-1.5zM12 37h21v-5H12v5zm2-3h17v2H14v-2z"
    />
  </Svg>
);
