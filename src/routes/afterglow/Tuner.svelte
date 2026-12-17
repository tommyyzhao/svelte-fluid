<script lang="ts">
	let { label, value = $bindable(), min, max, step, unit = '', commit }: {
		label: string;
		value: number;
		min: number;
		max: number;
		step: number;
		unit?: string;
		commit?: () => void;
	} = $props();

	const digits = $derived(Math.max(0, -Math.round(Math.log10(step))));
	let center = $state<number | null>(null);
	const span = $derived(step * 20);
	const low = $derived(center === null ? min : Math.max(min, +(center - span).toFixed(digits)));
	const high = $derived(center === null ? max : Math.min(max, +(center + span).toFixed(digits)));
	const progress = $derived(100 * (value - low) / (high - low));

	function set(next: number) {
		if (!Number.isFinite(next)) return;
		const n = +Math.max(min, Math.min(max, next)).toFixed(digits);
		if (n === value) return;
		if (n < low || n > high) center = n;
		value = n;
		commit?.();
	}

	function accept(field: HTMLInputElement) {
		set(field.valueAsNumber);
		field.value = value.toFixed(digits);
	}
</script>

<div class="tuner">
	<div class="line">
		<span>{label}{#if unit} <small>{unit}</small>{/if}</span>
		<div class="number">
			<button aria-label={'Decrease ' + label} disabled={value <= min} onclick={() => set(value - step)}>−</button>
			<input type="number" aria-label={label} {min} {max} {step} value={value.toFixed(digits)}
				inputmode={digits ? 'decimal' : 'numeric'}
				onfocus={(e) => e.currentTarget.select()}
				onblur={(e) => accept(e.currentTarget)}
				onkeydown={(e) => {
					if (e.key === 'Escape') e.currentTarget.value = value.toFixed(digits);
					if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
					if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
						e.preventDefault();
						set(value + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1));
					}
				}} />
			<button aria-label={'Increase ' + label} disabled={value >= max} onclick={() => set(value + step)}>+</button>
		</div>
	</div>
	<div class="line">
		<input type="range" aria-label={label + ' slider'} min={low} max={high} {step} bind:value
			style:--fill={progress + '%'} onchange={() => commit?.()} />
		{#if max - min > 40 * step}
			<button class="fine" aria-label={'Fine adjustment for ' + label} aria-pressed={center !== null}
				onclick={() => center = center === null ? value : null}>Fine</button>
		{/if}
	</div>
	{#if center !== null}
		<div class="bounds"><span>{low.toFixed(digits)}</span><span>{high.toFixed(digits)}</span></div>
	{/if}
</div>

<style>
	.line,.number,.bounds { display:flex; align-items:center; justify-content:space-between; gap:8px }
	.line { min-height:30px }
	.number { gap:0; border-radius:8px; background:#0e1119; border:1px solid #394253 }
	small { margin-left:4px }
	small,.bounds { color:var(--muted); font-size:11px; font-variant-numeric:tabular-nums }
	.bounds { margin:-4px 54px 0 0 }
	button,input { font:inherit; color:inherit; background:transparent; border:0; padding:0; border-radius:6px }
	button { min-width:30px; height:30px; cursor:pointer; font-size:17px; color:#d4e1f4 }
	button:hover { background:#303a4b }
	button:disabled { opacity:.35; cursor:default }
	input[type=number] { width:64px; height:30px; text-align:center; appearance:textfield; font-variant-numeric:tabular-nums; color:var(--ice); font-weight:600 }
	input::-webkit-inner-spin-button,input::-webkit-outer-spin-button { appearance:none; margin:0 }
	input[type=range] { flex:1; min-width:0; margin:0; height:30px; appearance:none; cursor:ew-resize;
		background:linear-gradient(to right,var(--ice) var(--fill),#485264 var(--fill)) center / 100% 3px no-repeat }
	input::-webkit-slider-thumb { appearance:none; width:14px; height:14px; background:#f1f7ff; border-radius:50%; box-shadow:0 1px 4px #0009 }
	input::-moz-range-thumb { background:#f1f7ff; border:0; border-radius:50%; width:14px; height:14px }
	.fine { font-size:12px; min-width:46px; color:var(--muted) }
	.fine[aria-pressed=true] { background:#244754; color:var(--ice) }
	@media(pointer:coarse) { button,input[type=number] { min-width:36px; height:36px } }
</style>
