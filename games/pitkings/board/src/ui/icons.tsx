import type { ReactNode } from "react";

function Icon({ children }: { children: ReactNode }) {
	return (
		<svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
			{children}
		</svg>
	);
}

export const SelectIcon = () => (
	<Icon>
		<path d="M5 3l14 7-6 2-2 6z" fill="currentColor" />
	</Icon>
);

export const HandIcon = () => (
	<Icon>
		<path d="M8 11V5a1.5 1.5 0 013 0v5m0-1V4a1.5 1.5 0 013 0v6m0-4a1.5 1.5 0 013 0v8c0 4-2.5 7-6.5 7C9 21 7.5 19 5 15l-1.2-2a1.5 1.5 0 012.6-1.5L8 13" />
	</Icon>
);

export const PenIcon = () => (
	<Icon>
		<path d="M4 20l1-4L16 5l3 3L8 19z" />
		<path d="M14 7l3 3" />
	</Icon>
);

export const NoteIcon = () => (
	<Icon>
		<path d="M5 4h14v10l-5 5H5z" />
		<path d="M14 19v-5h5" />
	</Icon>
);

export const ArrowIcon = () => (
	<Icon>
		<path d="M5 19L19 5M10 5h9v9" />
	</Icon>
);

export const ImageIcon = () => (
	<Icon>
		<rect x="3.5" y="5" width="17" height="14" rx="2" />
		<circle cx="9" cy="10" r="1.5" />
		<path d="M4 17l5-4 4 3 3-2 4 3" />
	</Icon>
);

export const UndoIcon = () => (
	<Icon>
		<path d="M8 5L4 9l4 4" />
		<path d="M4 9h10a5 5 0 010 10h-4" />
	</Icon>
);

export const RedoIcon = () => (
	<Icon>
		<path d="M16 5l4 4-4 4" />
		<path d="M20 9H10a5 5 0 000 10h4" />
	</Icon>
);

export const LogoIcon = () => (
	<svg className="logo-mark" viewBox="0 0 14 14" aria-hidden="true">
		<circle cx="4" cy="4" r="2.2" />
		<circle cx="10" cy="10" r="2.2" />
		<path d="M6 6l2 2" />
	</svg>
);
