import type { ReactNode } from "react";
import { LabControls } from "@/components/lab-controls";
import { LabNav } from "@/components/lab-nav";

export default function LabLayout({ children }: { children: ReactNode }) {
	return (
		<>
			<LabNav />
			{children}
			<LabControls />
		</>
	);
}
