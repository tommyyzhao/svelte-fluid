# svelte-fluid — Presets (15 zero-config wrappers)

Canonical HTML: https://svelte-fluid.dev/docs/presets · Index: https://svelte-fluid.dev/llms.txt · Skill: https://svelte-fluid.dev/SKILL.md

Each preset pins a fixed `<Fluid>` config and accepts ONLY narrow common props: `width?: number`, `height?: number` (CSS pixels), `class?: string`, `style?: string`, `seed?: number`, `lazy?: boolean | 'once'`, `maxPixelRatio?: number | null`, `maxFps?: number | null`, `splatOnHover?: boolean`, `aria-label?: string`, `backColor?: RGB`, `transparent?: boolean`. Shaped vessels (`Toroidal`, `FrozenSwirl`, `CircularFluid`, `AnnularFluid`, `FrameFluid`, `SvgPathFluid`, `LavaLamp`, `Venturi`) automatically set `clipBackColor` when `transparent` is true. Flow scenes (`GasFlare`, `Venturi`, `TeslaValve`, `Karman`) also accept `pointerInput?: boolean`; `TeslaValve` adds `wallColor?: string` (default `'transparent'`); `FrameFluid` adds `innerCornerRadius?: number` and `outerCornerRadius?: number`.

## Every preset config (forkable <Fluid> recipe)

### FuzzyLiquid — Fuzzy Liquid

Macro-still pastel clouds with crisp, fractal lace micro-ruffles (zero viscosity, high curl, MacCormack + AgX) that cool gently and lock.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		initialSplatCount={0}
		initialSplatDensity={36}
		initialSplatRadius={3.8}
		initialSplatDistribution="stratified"
		initialFill={null}
		densityDissipation={0}
		initialDensityDissipation={0.28}
		initialDensityDissipationDuration={3.5}
		initialDensityDissipationCurve="exp"
		interactionDensityDissipation={null}
		densityLockTarget={null}
		dyeAdvection="maccormack"
		velocityDissipation={0.62}
		ambientDrift={0}
		curl={30}
		vorticityAdaptive={0.35}
		pressure={0.8}
		pressureIterations={24}
		pointerInput
		pointerMode="hybrid"
		splatOnHover
		splatRadius={0.09}
		stirRadius={0.06}
		splatForce={1600}
		stirForce={1300}
		shading
		specular={0.14}
		colorful
		toneMapping="agx"
		bloom
		bloomIterations={5}
		bloomResolution={160}
		bloomIntensity={0.45}
		bloomThreshold={0.9}
		bloomSoftKnee={0.7}
		sunrays={false}
		simResolution={128}
		dyeResolution={512}
		backColor={{ r: 6, g: 6, b: 10 }}
		initialBackColor={{ r: 255, g: 255, b: 255 }}
		initialBackColorDuration={2.2}
	/>
</div>
```

### LavaLamp — Lava Lamp

Warm buoyant blobs rising in a glass vessel.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		containerShape={{
			type: 'roundedRect',
			cx: 0.5,
			cy: 0.5,
			halfW: 0.495,
			halfH: 0.495,
			cornerRadius: 0.08
		}}
		glass
		glassRefraction={0.3}
		glassReflectivity={0.08}
		glassChromatic={0.1}
		curl={5}
		densityDissipation={0}
		initialDensityDissipation={0.25}
		initialDensityDissipationDuration={1}
		velocityDissipation={0}
		pressure={0.8}
		splatRadius={0.22}
		initialSplatRadius={0.75}
		splatForce={1800}
		shading
		colorful={false}
		bloom={false}
		sunrays={false}
		dyeResolution={384}
		initialSplatCount={0}
		backColor={{ r: 222, g: 218, b: 215 }}
		presetSplats={[
			{
				x: 0.12,
				y: 0.06,
				dx: 8,
				dy: 180,
				color: { r: 1.7, g: 0.12, b: 0.08 }
			},
			{
				x: 0.28,
				y: 0.1,
				dx: -5,
				dy: 160,
				color: { r: 1.8, g: 0.45, b: 0.08 }
			},
			{
				x: 0.45,
				y: 0.04,
				dx: 12,
				dy: 210,
				color: { r: 1.7, g: 0.95, b: 0.18 }
			},
			{
				x: 0.62,
				y: 0.12,
				dx: -8,
				dy: 180,
				color: { r: 1.8, g: 0.62, b: 0.12 }
			},
			{
				x: 0.78,
				y: 0.06,
				dx: -15,
				dy: 200,
				color: { r: 1.7, g: 0.3, b: 0.22 }
			},
			{
				x: 0.9,
				y: 0.1,
				dx: -10,
				dy: 170,
				color: { r: 1.6, g: 0.18, b: 0.4 }
			},
			{
				x: 0.5,
				y: 0.18,
				dx: 4,
				dy: 140,
				color: { r: 1.7, g: 0.55, b: 0.05 }
			},
			{
				x: 0.24,
				y: 0.16,
				dx: 10,
				dy: 150,
				color: { r: 1.5, g: 0.08, b: 0.18 }
			}
		]}
	/>
</div>
```

### Plasma — Plasma

A visual fluid preset of full-spectrum jets churning at the center.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		curl={40}
		densityDissipation={0.12}
		initialDensityDissipation={0.6}
		initialDensityDissipationDuration={2}
		velocityDissipation={0.08}
		pressure={0.8}
		splatRadius={0.22}
		initialSplatRadius={0.35}
		splatForce={2400}
		shading
		colorful
		colorUpdateSpeed={8}
		bloom
		bloomIterations={5}
		bloomResolution={160}
		bloomThreshold={0.6}
		bloomIntensity={1.5}
		sunrays
		sunraysWeight={0.5}
		dyeResolution={512}
		initialSplatCount={0}
		backColor={{ r: 4, g: 2, b: 12 }}
		presetSplats={[
			{
				x: 0.5,
				y: 0.95,
				dx: 0,
				dy: -600,
				color: { r: 1.8, g: 0.05, b: 0.1 }
			},
			{
				x: 0.83,
				y: 0.83,
				dx: -424,
				dy: -424,
				color: { r: 1.8, g: 0.7, b: 0.05 }
			},
			{
				x: 0.95,
				y: 0.5,
				dx: -600,
				dy: 0,
				color: { r: 1.5, g: 1.5, b: 0.05 }
			},
			{
				x: 0.83,
				y: 0.17,
				dx: -424,
				dy: 424,
				color: { r: 0.1, g: 1.8, b: 0.2 }
			},
			{
				x: 0.5,
				y: 0.05,
				dx: 0,
				dy: 600,
				color: { r: 0.05, g: 1.5, b: 1.8 }
			},
			{
				x: 0.17,
				y: 0.17,
				dx: 424,
				dy: 424,
				color: { r: 0.1, g: 0.15, b: 2.2 }
			},
			{
				x: 0.05,
				y: 0.5,
				dx: 600,
				dy: 0,
				color: { r: 1, g: 0.05, b: 2 }
			},
			{
				x: 0.17,
				y: 0.83,
				dx: 424,
				dy: -424,
				color: { r: 1.8, g: 0.05, b: 1.2 }
			}
		]}
		autoSplatRate={0.4}
		autoSplatCount={4}
		autoSplatEvenX={false}
		autoSplatCenterY={0.5}
	/>
</div>
```

### InkInWater — Ink in Water

Ink droplets sinking through dark water.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		curl={8}
		densityDissipation={0.3}
		velocityDissipation={0.15}
		pressure={0.85}
		splatRadius={0.12}
		splatForce={1400}
		shading
		colorful={false}
		bloom
		bloomIterations={5}
		bloomResolution={160}
		bloomIntensity={0.6}
		bloomThreshold={0.4}
		sunrays={false}
		dyeResolution={512}
		autoSplatRate={0.2}
		autoSplatColor={{ r: 0.06, g: 0.07, b: 0.5 }}
		autoSplatVelocityX={0}
		autoSplatVelocityY={-180}
		autoSplatCenterY={0.9}
		initialSplatCount={0}
		backColor={{ r: 6, g: 8, b: 20 }}
		presetSplats={[
			{
				x: 0.3,
				y: 0.9,
				dx: 15,
				dy: -180,
				color: { r: 0.08, g: 0.06, b: 0.55 }
			},
			{
				x: 0.5,
				y: 0.94,
				dx: -10,
				dy: -220,
				color: { r: 0.04, g: 0.1, b: 0.5 }
			},
			{
				x: 0.7,
				y: 0.88,
				dx: 12,
				dy: -200,
				color: { r: 0.12, g: 0.05, b: 0.45 }
			},
			{
				x: 0.42,
				y: 0.85,
				dx: -8,
				dy: -160,
				color: { r: 0.03, g: 0.08, b: 0.48 }
			},
			{
				x: 0.6,
				y: 0.92,
				dx: 5,
				dy: -190,
				color: { r: 0.06, g: 0.04, b: 0.52 }
			}
		]}
	/>
</div>
```

### FrozenSwirl — Frozen Swirl

A single icy whirlpool that spins out and freezes in place.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		containerShape={{ type: 'circle', cx: 0.5, cy: 0.5, radius: 0.49 }}
		curl={65}
		densityDissipation={0}
		velocityDissipation={1.5}
		dyeAdvection="maccormack"
		pressure={0.92}
		splatRadius={0.16}
		initialSplatRadius={0.34}
		splatForce={2400}
		shading
		colorful={false}
		toneMapping="neutral"
		bloom
		bloomIterations={5}
		bloomResolution={160}
		bloomThreshold={0.55}
		bloomIntensity={0.9}
		sunrays={false}
		dyeResolution={512}
		initialSplatCount={0}
		backColor={{ r: 4, g: 10, b: 28 }}
		presetSplats={[
			{
				x: 0.5,
				y: 0.78,
				dx: -1250,
				dy: -160,
				color: { r: 0.06, g: 0.55, b: 2.4 }
			},
			{
				x: 0.74,
				y: 0.62,
				dx: -320,
				dy: 1180,
				color: { r: 0.04, g: 1.75, b: 2.35 }
			},
			{
				x: 0.72,
				y: 0.34,
				dx: 960,
				dy: 820,
				color: { r: 0.16, g: 0.28, b: 2.3 }
			},
			{
				x: 0.5,
				y: 0.22,
				dx: 1250,
				dy: 160,
				color: { r: 0.04, g: 1.45, b: 2.15 }
			},
			{
				x: 0.26,
				y: 0.38,
				dx: 320,
				dy: -1180,
				color: { r: 0.12, g: 2.1, b: 2.2 }
			},
			{
				x: 0.28,
				y: 0.66,
				dx: -960,
				dy: -820,
				color: { r: 0.42, g: 1.15, b: 2.45 }
			}
		]}
	/>
</div>
```

### Aurora — Aurora

Green and magenta ribbons, like northern lights.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		curl={40}
		densityDissipation={0}
		velocityDissipation={0.3}
		pressure={0.85}
		splatRadius={0.18}
		initialSplatRadius={0.4}
		splatForce={2200}
		shading
		colorful={false}
		bloom
		bloomIterations={5}
		bloomResolution={160}
		bloomIntensity={1.5}
		sunrays
		sunraysWeight={1.4}
		dyeResolution={512}
		initialSplatCount={0}
		backColor={{ r: 2, g: 4, b: 18 }}
		presetSplats={[
			{
				x: 0.15,
				y: 0.55,
				dx: 700,
				dy: 80,
				color: { r: 0.1, g: 1.6, b: 0.45 }
			},
			{
				x: 0.45,
				y: 0.6,
				dx: 600,
				dy: -60,
				color: { r: 0.15, g: 1.4, b: 0.55 }
			},
			{
				x: 0.78,
				y: 0.5,
				dx: -550,
				dy: 90,
				color: { r: 1.5, g: 0.25, b: 1.4 }
			},
			{
				x: 0.3,
				y: 0.45,
				dx: 500,
				dy: 30,
				color: { r: 0.45, g: 0.9, b: 1.6 }
			},
			{
				x: 0.65,
				y: 0.62,
				dx: -650,
				dy: -40,
				color: { r: 0.3, g: 1.5, b: 0.85 }
			}
		]}
	/>
</div>
```

### CircularFluid — Circular Fluid

Fluid swirling inside a circular container.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		containerShape={{ type: 'circle', cx: 0.5, cy: 0.5, radius: 0.49 }}
		curl={35}
		densityDissipation={0.15}
		initialDensityDissipation={0.5}
		initialDensityDissipationDuration={2}
		velocityDissipation={0.06}
		pressure={0.8}
		splatRadius={0.22}
		initialSplatRadius={0.38}
		splatForce={2200}
		shading
		colorful
		colorUpdateSpeed={8}
		bloom
		bloomIterations={5}
		bloomResolution={160}
		bloomThreshold={0.6}
		bloomIntensity={1}
		sunrays={false}
		dyeResolution={512}
		initialSplatCount={0}
		backColor={{ r: 4, g: 2, b: 12 }}
		presetSplats={[
			{
				x: 0.5,
				y: 0.85,
				dx: 0,
				dy: -500,
				color: { r: 0.9, g: 0.03, b: 0.05 }
			},
			{
				x: 0.64,
				y: 0.75,
				dx: -354,
				dy: -354,
				color: { r: 0.9, g: 0.35, b: 0.03 }
			},
			{
				x: 0.69,
				y: 0.5,
				dx: -500,
				dy: 0,
				color: { r: 0.8, g: 0.8, b: 0.03 }
			},
			{
				x: 0.64,
				y: 0.25,
				dx: -354,
				dy: 354,
				color: { r: 0.05, g: 0.9, b: 0.1 }
			},
			{
				x: 0.5,
				y: 0.15,
				dx: 0,
				dy: 500,
				color: { r: 0.03, g: 0.75, b: 0.9 }
			},
			{
				x: 0.36,
				y: 0.25,
				dx: 354,
				dy: 354,
				color: { r: 0.05, g: 0.08, b: 1.1 }
			},
			{
				x: 0.31,
				y: 0.5,
				dx: 500,
				dy: 0,
				color: { r: 0.5, g: 0.03, b: 1 }
			},
			{
				x: 0.36,
				y: 0.75,
				dx: 354,
				dy: -354,
				color: { r: 0.9, g: 0.03, b: 0.6 }
			}
		]}
		autoSplatRate={1.2}
		autoSplatCount={1}
		autoSplatCenterY={0.5}
		autoSplatBandHeight={0.8}
		autoSplatSwirl={500}
	/>
</div>
```

### FrameFluid — Frame Fluid

Fluid circulating around a rectangular cutout.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		containerShape={{
			type: 'frame',
			cx: 0.5,
			cy: 0.5,
			halfW: 0.25,
			halfH: 0.25
		}}
		curl={30}
		densityDissipation={0.08}
		initialDensityDissipation={0.5}
		initialDensityDissipationDuration={2}
		velocityDissipation={0.06}
		pressure={0.8}
		splatRadius={0.24}
		initialSplatRadius={0.42}
		splatForce={2200}
		shading
		colorful
		colorUpdateSpeed={8}
		bloom
		bloomIterations={5}
		bloomResolution={160}
		bloomThreshold={0.6}
		bloomIntensity={0.9}
		sunrays={false}
		dyeResolution={512}
		initialSplatCount={0}
		backColor={{ r: 0, g: 0, b: 0 }}
		presetSplats={[
			{
				x: 0.5,
				y: 0.92,
				dx: 400,
				dy: 0,
				color: { r: 0.9, g: 0.1, b: 0.1 }
			},
			{
				x: 0.92,
				y: 0.5,
				dx: 0,
				dy: -400,
				color: { r: 0.1, g: 0.9, b: 0.1 }
			},
			{
				x: 0.5,
				y: 0.08,
				dx: -400,
				dy: 0,
				color: { r: 0.1, g: 0.1, b: 0.9 }
			},
			{
				x: 0.08,
				y: 0.5,
				dx: 0,
				dy: 400,
				color: { r: 0.9, g: 0.9, b: 0.1 }
			},
			{
				x: 0.9,
				y: 0.9,
				dx: -300,
				dy: -300,
				color: { r: 0.9, g: 0.5, b: 0.1 }
			},
			{
				x: 0.9,
				y: 0.1,
				dx: -300,
				dy: 300,
				color: { r: 0.1, g: 0.9, b: 0.5 }
			},
			{
				x: 0.1,
				y: 0.1,
				dx: 300,
				dy: 300,
				color: { r: 0.5, g: 0.1, b: 0.9 }
			},
			{
				x: 0.1,
				y: 0.9,
				dx: 300,
				dy: -300,
				color: { r: 0.9, g: 0.1, b: 0.9 }
			}
		]}
		autoSplatRate={0.5}
		autoSplatCount={6}
		autoSplatCenterY={0.5}
		autoSplatBandHeight={0.92}
		autoSplatSwirl={300}
	/>
</div>
```

### AnnularFluid — Annular Fluid

A ring-vortex orbiting between two concentric circles.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		containerShape={{
			type: 'annulus',
			cx: 0.5,
			cy: 0.5,
			innerRadius: 0.14,
			outerRadius: 0.49
		}}
		curl={35}
		densityDissipation={0.08}
		initialDensityDissipation={0.5}
		initialDensityDissipationDuration={2}
		velocityDissipation={0.06}
		pressure={0.8}
		splatRadius={0.22}
		initialSplatRadius={0.38}
		splatForce={2200}
		shading
		colorful
		colorUpdateSpeed={8}
		bloom
		bloomIterations={5}
		bloomResolution={160}
		bloomThreshold={0.6}
		bloomIntensity={1}
		sunrays={false}
		dyeResolution={512}
		initialSplatCount={0}
		backColor={{ r: 4, g: 2, b: 12 }}
		presetSplats={[
			{
				x: 0.5,
				y: 0.8,
				dx: 400,
				dy: 0,
				color: { r: 0.9, g: 0.1, b: 0.1 }
			},
			{
				x: 0.61,
				y: 0.71,
				dx: 283,
				dy: -283,
				color: { r: 0.9, g: 0.5, b: 0.1 }
			},
			{
				x: 0.67,
				y: 0.5,
				dx: 0,
				dy: -400,
				color: { r: 0.8, g: 0.8, b: 0.1 }
			},
			{
				x: 0.61,
				y: 0.29,
				dx: -283,
				dy: -283,
				color: { r: 0.1, g: 0.9, b: 0.2 }
			},
			{
				x: 0.5,
				y: 0.2,
				dx: -400,
				dy: 0,
				color: { r: 0.1, g: 0.7, b: 0.9 }
			},
			{
				x: 0.39,
				y: 0.29,
				dx: -283,
				dy: 283,
				color: { r: 0.1, g: 0.1, b: 0.9 }
			},
			{
				x: 0.33,
				y: 0.5,
				dx: 0,
				dy: 400,
				color: { r: 0.6, g: 0.1, b: 0.9 }
			},
			{
				x: 0.39,
				y: 0.71,
				dx: 283,
				dy: 283,
				color: { r: 0.9, g: 0.1, b: 0.6 }
			}
		]}
		autoSplatRate={0.5}
		autoSplatCount={5}
		autoSplatCenterY={0.5}
		autoSplatBandHeight={0.8}
		autoSplatSwirl={600}
	/>
</div>
```

### SvgPathFluid — SVG Path Fluid

Fluid confined to an ampersand glyph (text container shape).

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		containerShape={{
			type: 'svgPath',
			text: '&',
			font: 'bold 200px Georgia, serif',
			fillRule: 'evenodd'
		}}
		curl={30}
		densityDissipation={0.3}
		velocityDissipation={0.1}
		pressure={0.8}
		splatRadius={0.2}
		initialSplatRadius={0.3}
		splatForce={2200}
		shading
		colorful
		bloom
		bloomIterations={5}
		bloomResolution={160}
		bloomIntensity={0.9}
		sunrays={false}
		dyeResolution={512}
		initialSplatCount={8}
		backColor={{ r: 2, g: 2, b: 8 }}
		autoSplatRate={0.8}
		autoSplatCount={1}
		autoSplatBandHeight={0.92}
		autoSplatSwirl={400}
	/>
</div>
```

### Toroidal — Toroidal

Full-spectrum flow circulating in a ring.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		containerShape={{
			type: 'annulus',
			cx: 0.5,
			cy: 0.5,
			innerRadius: 0.14,
			outerRadius: 0.49
		}}
		curl={50}
		densityDissipation={0.25}
		initialDensityDissipation={0.6}
		initialDensityDissipationDuration={2}
		velocityDissipation={0.02}
		pressure={0.8}
		splatRadius={0.28}
		initialSplatRadius={0.4}
		splatForce={2400}
		shading
		colorful
		colorUpdateSpeed={8}
		bloom
		bloomIterations={5}
		bloomResolution={160}
		bloomThreshold={0.5}
		bloomIntensity={1.8}
		sunrays
		sunraysWeight={0.6}
		dyeResolution={512}
		initialSplatCount={0}
		backColor={{ r: 2, g: 2, b: 10 }}
		presetSplats={[
			{
				x: 0.7423076923076923,
				y: 0.5,
				dx: 0,
				dy: 300,
				color: { r: 1.8, g: 0.05, b: 0.1 }
			},
			{
				x: 0.6713115384615385,
				y: 0.7227049999999999,
				dx: -212.1,
				dy: 212.1,
				color: { r: 1.8, g: 0.7, b: 0.05 }
			},
			{
				x: 0.5,
				y: 0.815,
				dx: -300,
				dy: 0,
				color: { r: 1.5, g: 1.5, b: 0.05 }
			},
			{
				x: 0.32868846153846154,
				y: 0.7227049999999999,
				dx: -212.1,
				dy: -212.1,
				color: { r: 0.1, g: 1.8, b: 0.2 }
			},
			{
				x: 0.25769230769230766,
				y: 0.5,
				dx: 0,
				dy: -300,
				color: { r: 0.05, g: 1.5, b: 1.8 }
			},
			{
				x: 0.32868846153846154,
				y: 0.277295,
				dx: 212.1,
				dy: -212.1,
				color: { r: 0.1, g: 0.15, b: 2.2 }
			},
			{
				x: 0.5,
				y: 0.185,
				dx: 300,
				dy: 0,
				color: { r: 1, g: 0.05, b: 2 }
			},
			{
				x: 0.6713115384615385,
				y: 0.277295,
				dx: 212.1,
				dy: 212.1,
				color: { r: 1.8, g: 0.05, b: 1.2 }
			}
		]}
	/>
</div>
```

### GasFlare — Gas Flare

A hot buoyant flame whose origin tracks your cursor.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		flow={{
			mode: 'live',
			walls: 'no-slip',
			boundary: { left: 'open', right: 'open', top: 'open', bottom: 'open' },
			sources: [
				{
					kind: 'line',
					from: { x: 0.468, y: 0.16 },
					to: { x: 0.532, y: 0.16 },
					inflow: true,
					velocity: { x: 6, y: 185 },
					dye: { r: 1.2, g: 0.42, b: 0.06 },
					scalars: { temperature: 2.2 },
					rate: 60,
					radius: 0.036,
					profile: 'parabolic'
				}
			],
			outlets: [
				{
					edge: 'top',
					from: 0,
					to: 1,
					width: 0.09,
					clearDye: 0.15,
					clearScalars: true,
					clearVelocity: true,
					velocity: 'relax',
					relaxRate: 12
				},
				{
					edge: 'left',
					from: 0,
					to: 1,
					width: 0.035,
					clearDye: 0.35,
					clearScalars: false,
					clearVelocity: false
				},
				{
					edge: 'right',
					from: 0,
					to: 1,
					width: 0.035,
					clearDye: 0.35,
					clearScalars: false,
					clearVelocity: false
				}
			],
			scalarFields: [
				{
					name: 'temperature',
					dissipation: 0.62,
					advection: 'standard',
					range: [0, 2.2],
					diffusivity: 0.0014,
					diffusionIterations: 2,
					wall: 'isothermal',
					radiativeCooling: 0.18
				}
			],
			forces: [
				{
					kind: 'buoyancy',
					scalar: 'temperature',
					direction: { x: 0, y: 1 },
					strength: 280,
					ambient: 0.04
				},
				{
					kind: 'disturbance',
					acceleration: 95,
					scale: 3.4,
					correlationTime: 0.55,
					seed: 701,
					region: { x: 0.05, y: 0.05, width: 0.9, height: 0.9 }
				},
				{
					kind: 'pressureGradient',
					vector: { x: 10, y: 0 }
				}
			],
			visualization: {
				colorBy: 'temperature',
				scalar: 'temperature',
				glowBy: 'scalar',
				transfer: 'fire',
				range: [0, 1.85],
				scale: 1.35
			}
		}}
		openBoundary
		curl={4}
		vorticityAdaptive={0.8}
		viscosity={0.004}
		viscosityIterations={4}
		densityDissipation={0.55}
		initialDensityDissipation={0.65}
		velocityDissipation={0.08}
		pressure={0.88}
		pressureIterations={20}
		splatRadius={0.08}
		splatForce={2000}
		shading={false}
		colorful={false}
		toneMapping="agx"
		bloom
		bloomIterations={4}
		bloomResolution={160}
		bloomThreshold={0.42}
		bloomIntensity={1.05}
		sunrays={false}
		sunraysWeight={0}
		simResolution={128}
		dyeResolution={384}
		autoPerformance
		autoPerformanceMinPressureIterations={14}
		initialSplatCount={0}
		backColor={{ r: 6, g: 6, b: 8 }}
	/>
</div>
```

### Venturi — Venturi

Flow accelerating through a pinched throat.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		obstructions={[
			{
				d: 'M0 0 L100 0 L100 18 C75 18 62 44 50 44 C38 44 25 18 0 18 Z',
				fit: 'fill'
			},
			{
				d: 'M0 100 L100 100 L100 82 C75 82 62 56 50 56 C38 56 25 82 0 82 Z',
				fit: 'fill'
			}
		]}
		flow={{
			mode: 'live',
			boundary: { left: 'open', right: 'open', top: 'wall', bottom: 'wall' },
			forces: [
				{
					kind: 'pressureGradient',
					vector: { x: 42, y: 0 }
				}
			],
			outlets: [
				{
					edge: 'right',
					from: 0,
					to: 1,
					width: 0.05,
					clearDye: 0.35,
					clearScalars: true,
					clearVelocity: true
				}
			],
			visualization: {
				colorBy: 'speed',
				glowBy: 'none',
				transfer: 'cfd',
				range: [0, 170],
				scale: 1.12
			}
		}}
		openBoundary
		curl={0}
		densityDissipation={0.35}
		velocityDissipation={0.09}
		maxTimeStep={0.016666666666666666}
		substeps={1}
		viscosity={0.0128}
		viscosityIterations={5}
		wallFriction={0.16}
		wallFrictionWidth={2}
		pressure={0.9}
		pressureIterations={26}
		splatRadius={0.055}
		splatForce={2200}
		shading={false}
		colorful={false}
		bloom={false}
		bloomThreshold={0.6}
		bloomIntensity={0.5}
		sunrays={false}
		simResolution={160}
		dyeResolution={512}
		initialSplatCount={0}
		backColor={{ r: 6, g: 10, b: 14 }}
	/>
</div>
```

### Karman — Kármán Vortex Street

Flow past a cylinder, evoking a von Kármán vortex street.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';
</script>

<div style="width: 100%; height: 420px">
	<Fluid
		obstructions={[
			{
				d: 'M 44.5 50 A 5.5 5.5 0 1 0 55.5 50 A 5.5 5.5 0 1 0 44.5 50 Z',
				viewBox: [0, 0, 100, 100],
				offset: { x: -0.26, y: -0.015 },
				fit: 'contain'
			}
		]}
		obstructionColor={{ r: 86, g: 98, b: 122 }}
		flow={{
			mode: 'live',
			walls: 'no-slip',
			boundary: { left: 'open', right: 'open', top: 'open', bottom: 'open' },
			forces: [
				{
					kind: 'pressureGradient',
					vector: { x: 46, y: 0 }
				}
			],
			sources: [
				{
					kind: 'point',
					x: 0.06,
					y: 0.39,
					dye: { r: 0.92, g: 0.34, b: 0.12 },
					rate: 32,
					radius: 0.018,
					inflow: true
				},
				{
					kind: 'point',
					x: 0.06,
					y: 0.46,
					dye: { r: 0.95, g: 0.72, b: 0.16 },
					rate: 32,
					radius: 0.018,
					inflow: true
				},
				{
					kind: 'point',
					x: 0.06,
					y: 0.54,
					dye: { r: 0.12, g: 0.82, b: 0.68 },
					rate: 32,
					radius: 0.018,
					inflow: true
				},
				{
					kind: 'point',
					x: 0.06,
					y: 0.61,
					dye: { r: 0.22, g: 0.48, b: 0.96 },
					rate: 32,
					radius: 0.018,
					inflow: true
				}
			],
			outlets: [
				{
					edge: 'right',
					from: 0,
					to: 1,
					width: 0.075,
					clearDye: 0.0064,
					clearScalars: true,
					clearVelocity: true,
					velocity: 'relax',
					relaxRate: 12
				},
				{
					edge: 'top',
					from: 0,
					to: 1,
					width: 0.045,
					clearDye: 0.0144,
					clearScalars: true,
					clearVelocity: false
				},
				{
					edge: 'bottom',
					from: 0,
					to: 1,
					width: 0.045,
					clearDye: 0.0144,
					clearScalars: true,
					clearVelocity: false
				},
				{
					edge: 'left',
					from: 0,
					to: 1,
					width: 0.02,
					clearDye: 0.2025,
					clearScalars: true,
					clearVelocity: false
				}
			],
			visualization: { colorBy: 'dye' }
		}}
		openBoundary
		curl={2}
		vorticityAdaptive={0.8}
		densityDissipation={0.42}
		velocityDissipation={0.05}
		maxTimeStep={0.016666666666666666}
		substeps={1}
		viscosity={0.004}
		viscosityIterations={4}
		wallFriction={0.22}
		wallFrictionWidth={2}
		pressure={0.9}
		pressureIterations={22}
		splatRadius={0.07}
		splatForce={2200}
		shading={false}
		colorful={false}
		bloom={false}
		sunrays={false}
		simResolution={144}
		dyeResolution={512}
		autoPerformance
		autoPerformanceMinPressureIterations={16}
		initialSplatCount={0}
		presetSplats={[
			{
				x: 0.04,
				y: 0.2,
				dx: 360,
				dy: 0,
				color: { r: 0.16, g: 0.14, b: 0.28 }
			},
			{
				x: 0.04,
				y: 0.36,
				dx: 360,
				dy: 0,
				color: { r: 0.08, g: 0.24, b: 0.3 }
			},
			{
				x: 0.04,
				y: 0.5,
				dx: 360,
				dy: 0,
				color: { r: 0.28, g: 0.22, b: 0.1 }
			},
			{
				x: 0.04,
				y: 0.64,
				dx: 360,
				dy: 0,
				color: { r: 0.08, g: 0.28, b: 0.18 }
			},
			{
				x: 0.04,
				y: 0.8,
				dx: 360,
				dy: 0,
				color: { r: 0.28, g: 0.12, b: 0.18 }
			}
		]}
		backColor={{ r: 4, g: 6, b: 14 }}
	/>
</div>
```

### TeslaValve — Tesla Valve

A pulsed hot jet through a Tesla-valve channel.

```svelte
<script>
	import { Fluid } from 'svelte-fluid';

	const containerShape = {
		type: 'svgPath',
		viewBox: [0, 0, 1220, 257],
		fillRule: 'evenodd',
		maskResolution: 2048,
		d: 'M 0 92.2 L 0.5 173.8 L 77.86 173.8 A 75 75 0 0 0 90.88 172.66 L 202.54 152.97 A 64 64 0 0 1 235.02 155.67 L 462.48 236.22 A 45 45 0 1 0 490.93 150.85 A 12.27 12.27 0 1 1 498.68 127.58 L 805.48 236.22 A 45 45 0 1 0 833.93 150.85 A 12.27 12.27 0 1 1 841.68 127.58 L 1148.48 236.22 A 45 45 0 1 0 1176.93 150.85 A 12.27 12.27 0 1 1 1184.68 127.58 L 1220 140.08 L 1220 54.19 L 1013.18 127.42 A 12.27 12.27 0 1 1 1005.43 104.15 A 45 45 0 1 0 976.98 18.78 L 670.18 127.42 A 12.27 12.27 0 1 1 662.43 104.15 A 45 45 0 1 0 633.98 18.78 L 327.18 127.42 A 12.27 12.27 0 1 1 319.43 104.15 A 45 45 0 1 0 290.98 18.78 L 103.09 85.32 A 120 120 0 0 1 63.03 92.2 L 0.5 92.2 Z M 305.5 59.79 A 15.75 15.75 0 0 1 316.01 89.48 L 227.34 120.88 A 0.14 0.14 0 0 1 227.25 120.88 L 180.38 104.28 A 0.1 0.1 0 0 1 180.38 104.09 Z M 648.5 59.79 A 15.75 15.75 0 0 1 659.01 89.48 L 570.34 120.88 A 0.14 0.14 0 0 1 570.25 120.88 L 523.38 104.28 A 0.1 0.1 0 0 1 523.38 104.09 Z M 991.5 59.79 A 15.75 15.75 0 0 1 1002.01 89.48 L 913.34 120.88 A 0.14 0.14 0 0 1 913.25 120.88 L 866.38 104.28 A 0.1 0.1 0 0 1 866.38 104.09 Z M 487.51 165.52 A 15.75 15.75 0 0 1 477 195.21 L 351.88 150.91 A 0.1 0.1 0 0 1 351.88 150.72 L 398.75 134.12 A 0.14 0.14 0 0 1 398.84 134.12 Z M 830.51 165.52 A 15.75 15.75 0 0 1 820 195.21 L 694.88 150.91 A 0.1 0.1 0 0 1 694.88 150.72 L 741.75 134.12 A 0.14 0.14 0 0 1 741.84 134.12 Z M 1173.51 165.52 A 15.75 15.75 0 0 1 1163 195.21 L 1037.88 150.91 A 0.1 0.1 0 0 1 1037.88 150.72 L 1084.75 134.12 A 0.14 0.14 0 0 1 1084.84 134.12 Z'
	};
</script>

<div style="width: 100%; height: 420px">
	<div style="width: 100%; height: 100%; display: grid; place-items: center; container-type: size; background: transparent">
		<div style="position: relative; width: min(100cqw, calc(100cqh * 3)); aspect-ratio: 3">
			<svg viewBox={containerShape.viewBox.join(' ')} style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; fill: rgb(0 0 0 / 0.24); filter: blur(clamp(3px, 1.8cqh, 10px)); transform: translateY(clamp(2px, 1.4cqh, 7px))" aria-hidden="true">
				<path d={containerShape.d} fill-rule="evenodd" />
			</svg>
			<Fluid
				{containerShape}
				flow={{
					mode: 'live',
					walls: 'no-slip',
					boundary: { left: 'open', right: 'open', top: 'wall', bottom: 'wall' },
					forces: [
						{
							kind: 'pressureGradient',
							vector: { x: 56, y: 0 }
						}
					],
					sources: [
						{
							kind: 'line',
							from: { x: 0.008, y: 0.389 },
							to: { x: 0.008, y: 0.59 },
							radius: 0.02,
							profile: 'parabolic',
							rate: 60,
							inflow: true,
							velocity: { x: 240, y: 0 },
							dye: { r: 0.002, g: 2.4, b: 1.8 },
							scalars: { temperature: 1 },
							pulse: { period: 1.2, floor: 0.3333333333333333, sharpness: 12 },
							dyeCycle: {
								period: 6,
								colors: [
									{ r: 0.002, g: 2.4, b: 1.8 },
									{ r: 1.8, g: 0.002, b: 2.4 },
									{ r: 2.4, g: 1.2, b: 0.002 }
								]
							}
						}
					],
					scalarFields: [
						{
							name: 'temperature',
							dissipation: 0,
							diffusivity: 0.0016,
							diffusionIterations: 3,
							wall: 'isothermal',
							radiativeCooling: 0,
							temperatureRatio: 6
						}
					],
					visualization: {
						emission: { scalar: 'temperature', intensity: 2, excitation: 14 }
					},
					outlets: [
						{
							edge: 'right',
							from: 0.16,
							to: 0.84,
							width: 0.08,
							clearDye: 1,
							clearScalars: false,
							clearVelocity: false
						}
					]
				}}
				simResolution={128}
				dyeResolution={384}
				substeps={1}
				maxTimeStep={0.008333333333333333}
				pressure={0.9}
				pressureIterations={60}
				viscosity={0.005}
				viscosityIterations={20}
				advectionScheme="maccormack"
				curl={0}
				velocityDissipation={0}
				densityDissipation={0}
				wallFriction={0}
				splatRadius={0.085}
				splatForce={2200}
				initialSplatCount={0}
				shading={false}
				colorful={false}
				sunrays={false}
				glass
				glassThickness={0.03}
				glassRefraction={0.5}
				glassReflectivity={0.04}
				glassChromatic={0.15}
				bloom
				bloomResolution={256}
				bloomIterations={6}
				bloomIntensity={0.5}
				bloomThreshold={1}
				toneMapping="agx"
				autoPerformance
				autoPerformanceMinPressureIterations={24}
				transparent
				pointerInput
				splatOnHover
				backColor={{ r: 0, g: 0, b: 0 }}
			/>
		</div>
	</div>
</div>
```
