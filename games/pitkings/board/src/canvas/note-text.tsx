/** Splits on web addresses; the capture group keeps them, at the odd positions. */
const WEB_ADDRESS = /(https:\/\/[^\s]+)/;

/** A note's text, with web addresses as links. */
export function NoteText({ text }: { text: string }) {
	let offset = 0;
	return (
		<div className="note-text">
			{text.split(WEB_ADDRESS).map((part, i) => {
				const key = offset;
				offset += part.length;
				if (i % 2 === 0) return part;
				return (
					<a key={key} href={part} target="_blank" rel="noreferrer" draggable={false}>
						{part.replace("https://", "")}
					</a>
				);
			})}
		</div>
	);
}
