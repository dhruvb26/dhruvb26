interface MeterProps {
	/** 0..1 */
	amount: number;
	blocks?: number;
	tone?: "text" | "accent" | "charge" | "muted";
}

/** A row of square blocks, the DOM twin of the HUD's meters. */
export function Meter({ amount, blocks = 8, tone = "text" }: MeterProps) {
	const filled = Math.round(Math.max(0, Math.min(1, amount)) * blocks);
	return (
		<span className="meter" data-tone={tone} aria-hidden>
			{Array.from({ length: blocks }, (_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: blocks have no identity beyond position
				<i key={i} data-on={i < filled || undefined} />
			))}
		</span>
	);
}
