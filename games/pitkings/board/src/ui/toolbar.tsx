import type { ReactNode } from "react";
import { redo, setBoard, undo, useBoard } from "../state/board";
import type { Tool } from "../state/interaction";
import {
	ArrowIcon,
	HandIcon,
	ImageIcon,
	NoteIcon,
	PenIcon,
	RedoIcon,
	SelectIcon,
	UndoIcon,
} from "./icons";

function ToolButton({ tool, label, children }: { tool: Tool; label: string; children: ReactNode }) {
	const isActive = useBoard((s) => s.tool === tool);
	return (
		<button
			type="button"
			title={label}
			aria-label={label}
			aria-pressed={isActive}
			data-tool={tool}
			onClick={() => setBoard({ tool })}
		>
			{children}
		</button>
	);
}

export function Toolbar({ onAddImage }: { onAddImage: () => void }) {
	const canUndo = useBoard((s) => s.history.undo.length > 0);
	const canRedo = useBoard((s) => s.history.redo.length > 0);
	return (
		<div className="panel toolbar" role="toolbar" aria-label="Tools">
			<ToolButton tool="select" label="Select (V)">
				<SelectIcon />
			</ToolButton>
			<ToolButton tool="hand" label="Pan (H, or hold Space)">
				<HandIcon />
			</ToolButton>
			<span className="separator" />
			<ToolButton tool="pen" label="Pen (P)">
				<PenIcon />
			</ToolButton>
			<ToolButton tool="note" label="Sticky note (N)">
				<NoteIcon />
			</ToolButton>
			<ToolButton tool="arrow" label="Connect two cards (A)">
				<ArrowIcon />
			</ToolButton>
			<button type="button" title="Add image (I)" aria-label="Add image (I)" onClick={onAddImage}>
				<ImageIcon />
			</button>
			<span className="separator" />
			<button
				type="button"
				title="Undo (Ctrl+Z)"
				aria-label="Undo"
				disabled={!canUndo}
				onClick={undo}
			>
				<UndoIcon />
			</button>
			<button
				type="button"
				title="Redo (Ctrl+Shift+Z)"
				aria-label="Redo"
				disabled={!canRedo}
				onClick={redo}
			>
				<RedoIcon />
			</button>
		</div>
	);
}
