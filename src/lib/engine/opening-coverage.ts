/**
 * Estimate a lower bound on every RGB channel of a white-hot burst.
 * Sampling the splat shader's Gaussian on a small grid avoids GPU readback.
 * Include the edges: a uniform random cloud is thinnest at the corners.
 */
export function openingCoverage(aspect: number, radius: number, inside: (x: number, y: number) => boolean) {
	const width = Math.min(64, Math.max(12, Math.ceil(24 * Math.sqrt(aspect))));
	const height = Math.min(64, Math.max(12, Math.ceil(24 / Math.sqrt(aspect))));
	const scale = 100 / (radius * Math.max(1, aspect));
	const probes: { x: number; y: number; floor: number }[] = [];
	for (let j = 0; j <= height; j++) {
		for (let i = 0; i <= width; i++) {
			const x = i / width;
			const y = j / height;
			if (inside(x, y)) probes.push({ x, y, floor: 0 });
		}
	}
	let weakest = probes[0];
	return {
		add(x: number, y: number, floor: number) {
			weakest = probes[0];
			for (const p of probes) {
				const dx = (p.x - x) * aspect;
				const dy = p.y - y;
				p.floor += floor * Math.exp(-(dx * dx + dy * dy) * scale);
				if (p.floor < weakest.floor) weakest = p;
			}
		},
		// Allow margin for pixels between probes and half-float rounding.
		gap: () => weakest?.floor < 1.4 ? weakest : null
	};
}
