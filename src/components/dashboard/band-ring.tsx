import { formatBand } from "@/lib/utils";

interface BandRingProps {
  current: number;
  target: number;
  size?: number;
}

/** Circular progress ring: current estimated band out of 9 with a tick marking the target band. */
export function BandRing({ current, target, size = 168 }: BandRingProps) {
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, Math.max(0, current / 9));
  const targetAngle = (Math.min(9, Math.max(0, target)) / 9) * 360 - 90;
  const rad = (targetAngle * Math.PI) / 180;
  const cx = size / 2;
  const inner = radius - stroke / 2 - 2;
  const outer = radius + stroke / 2 + 2;
  const reached = current >= target && current > 0;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Estimated band ${formatBand(current)} of target ${formatBand(target)}`}>
        <circle cx={cx} cy={cx} r={radius} fill="none" stroke="#E2E8F0" strokeWidth={stroke} />
        <circle
          cx={cx}
          cy={cx}
          r={radius}
          fill="none"
          stroke={reached ? "#10B981" : "#4F46E5"}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          transform={`rotate(-90 ${cx} ${cx})`}
          style={{ transition: "stroke-dashoffset 800ms ease" }}
        />
        <line
          x1={cx + inner * Math.cos(rad)}
          y1={cx + inner * Math.sin(rad)}
          x2={cx + outer * Math.cos(rad)}
          y2={cx + outer * Math.sin(rad)}
          stroke="#F59E0B"
          strokeWidth={3}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted">Estimated</span>
        <span className="text-4xl font-bold tracking-tight text-ink">{formatBand(current)}</span>
        <span className="text-xs text-muted">
          Target <span className="font-semibold text-amber-600">{formatBand(target)}</span>
        </span>
      </div>
    </div>
  );
}
