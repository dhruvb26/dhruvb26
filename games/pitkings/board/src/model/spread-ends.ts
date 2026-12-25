import { clamp } from "./geometry";

export interface SpreadRequest {
	/** Where this end would like to sit along the side. */
	at: number;
	/** How strongly it holds on to that spot when others crowd it. */
	weight: number;
}

/** Space kept clear at a side's corners. */
const CORNER_MARGIN = 14;
const PREFERRED_SPACING = 28;

interface Cluster {
	/** Ideal spot of the cluster's first member. */
	at: number;
	weight: number;
	count: number;
}

/**
 * Spreads points along a side so that neighbours are a readable distance apart while each stays as
 * close as possible to where it wanted to be. `requests` must be sorted by `at`.
 *
 * Works by pooling: ends that would collide are merged into a cluster, which then sits at the
 * weighted average of what its members wanted.
 */
export function spreadAlong(requests: SpreadRequest[], from: number, length: number): number[] {
	const margin = Math.min(CORNER_MARGIN, length / 3);
	const steps = requests.length - 1;
	const spacing = steps > 0 ? Math.min(PREFERRED_SPACING, (length - margin * 2) / steps) : 0;

	const clusters: Cluster[] = [];
	requests.forEach(({ at, weight }, i) => {
		let cluster: Cluster = { at: at - i * spacing, weight, count: 1 };
		for (let last = clusters.at(-1); last && last.at > cluster.at; last = clusters.at(-1)) {
			clusters.pop();
			const total = last.weight + cluster.weight;
			cluster = {
				at: (last.at * last.weight + cluster.at * cluster.weight) / total,
				weight: total,
				count: last.count + cluster.count,
			};
		}
		clusters.push(cluster);
	});

	const lowest = from + margin;
	const highest = from + length - margin - steps * spacing;
	return clusters
		.flatMap(({ at, count }) => Array<number>(count).fill(clamp(at, lowest, highest)))
		.map((at, i) => at + i * spacing);
}
