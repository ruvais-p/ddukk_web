import { useId } from 'react';

export default function GeometricEngraving({ icon }: { icon: 'star' | 'ring' }) {
  const id = useId();
  return (
    <svg className="geometric-engraving" aria-hidden="true" width="100%" height="100%">
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="108" height="108">
          {[9, 63].map(offset => (
            <image key={offset} href={`/ddu/${icon}.png`} x={offset} y={offset} width="36" height="36" />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
