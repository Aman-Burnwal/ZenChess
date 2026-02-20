import React from 'react';
import Svg, {Path} from 'react-native-svg';

interface PieceProps {
  size: number;
  color: string;
}

export const BlackPawn: React.FC<PieceProps> = ({size, color}) => (
  <Svg width={size} height={size} viewBox="0 0 45 45">
    <Path
      fill={color}
      d="M22.5 10c-1.4 0-2.5 1.1-2.5 2.5s1.1 2.5 2.5 2.5 2.5-1.1 2.5-2.5-1.1-2.5-2.5-2.5zm0 6c-1.4 0-2.5 1.1-2.5 2.5s1.1 2.5 2.5 2.5 2.5-1.1 2.5-2.5-1.1-2.5-2.5-2.5zm-1 5v2.5h5V21.5h-5zm-1.5 4.5c-.8 0-1.5.7-1.5 1.5s.7 1.5 1.5 1.5 1.5-.7 1.5-1.5-.7-1.5-1.5-1.5zM12 37h21v-5H12v5zm2-3h17v2H14v-2z"
    />
  </Svg>
);
