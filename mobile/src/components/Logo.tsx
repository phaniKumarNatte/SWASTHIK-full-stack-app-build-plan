import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

/** Map pin with an "S" cut out, in the brand gradient. */
export function Logo({ size = 96 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Swasthik">
      <Defs>
        <LinearGradient id="pin" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F97316" />
          <Stop offset="0.45" stopColor="#E11D48" />
          <Stop offset="1" stopColor="#D91B5C" />
        </LinearGradient>
      </Defs>
      <Path
        d="M50 4C29 4 14 19.500 14 39c0 23.500 25 44.500 33 55.500a3.800 3.800 0 0 0 6 0C61 83.500 86 62.500 86 39 86 19.500 71 4 50 4Z"
        fill="url(#pin)"
      />
      <Path
        d="M63.500 27.500C60 23.500 55 21.800 49.800 21.800c-7.600 0-13.300 3.700-13.300 9.900 0 13.600 27.500 6.600 27.500 19.800 0 6.300-6 10-14 10-5.800 0-11.300-2.100-14.900-6.400"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={8}
        strokeLinecap="round"
      />
    </Svg>
  );
}
