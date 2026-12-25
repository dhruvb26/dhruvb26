import { Meter } from "./meter";

/** Ten blocks that fill up, then one solid bar with the news written in it. */
export function SuperMeter({ amount }: { amount: number }) {
	const blocks = 10;
	const isReady = amount >= 1;
	return (
		<span
			className="super-meter"
			role="img"
			aria-label={isReady ? "Dragon ready" : `Dragon ${Math.floor(amount * 100)}%`}
		>
			{isReady ? (
				<strong className="pulse">Dragon ready</strong>
			) : (
				// Rounded down, so a full row never shows before the dragon can be called.
				<Meter amount={Math.floor(amount * blocks) / blocks} blocks={blocks} tone="muted" />
			)}
		</span>
	);
}
