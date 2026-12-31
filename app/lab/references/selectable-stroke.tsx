import { X } from "lucide-react";
import type { CSSProperties } from "react";
import { removeArrow, selectArrow } from "./notes-store";

/**
 * A wide, invisible line under a pen stroke that makes it easy to click. It turns into the
 * selection highlight. The canvas handles the click, so panning with Space still works over it.
 */
export function StrokeTarget({
	id,
	label,
	selected,
	d,
}: {
	id: string;
	label: string;
	selected: boolean;
	d?: string;
}) {
	return (
		// biome-ignore lint/a11y/useSemanticElements: a button element cannot be drawn inside an SVG
		<path
			data-arrow={id}
			d={d}
			role="button"
			tabIndex={0}
			aria-label={`${label}. Press Delete to remove it.`}
			aria-pressed={selected}
			onFocus={() => selectArrow(id)}
			className={`[pointer-events:stroke] cursor-pointer outline-none ${
				selected ? "stroke-[#3b82f6]/40" : "stroke-transparent hover:stroke-[#3b82f6]/20"
			}`}
			style={{ strokeWidth: "calc(16px * var(--label-scale, 1))" }}
		/>
	);
}

export function DeleteButton({
	id,
	className = "",
	style,
}: {
	id: string;
	className?: string;
	style?: CSSProperties;
}) {
	return (
		<button
			type="button"
			data-delete
			aria-label="Delete"
			title="Delete"
			onClick={() => removeArrow(id)}
			style={style}
			className={`pointer-events-auto flex size-6 cursor-default items-center justify-center rounded-sm border bg-background text-muted-foreground hover:text-foreground ${className}`}
		>
			<X className="size-4" aria-hidden="true" />
		</button>
	);
}
