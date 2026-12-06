<script lang="ts">
	import { blur } from 'svelte/transition';
	import IconJbbjuno from '$lib/components/icons/IconJbbjuno.svelte';
	import IconJbbjunoLogo from '$lib/components/icons/IconJbbjunoLogo.svelte';
	import { i18n } from '$lib/stores/app/i18n.store';

	interface Props {
		color?: 'lavender' | 'white';
		variant?: 'text' | 'icon';
	}

	let { color = 'lavender', variant = 'text' }: Props = $props();
</script>

<a aria-label={$i18n.core.home} href="/">
	{#if variant === 'text'}
		<span in:blur>
			<IconJbbjuno {color} />
		</span>
	{:else}
		<span in:blur>
			<IconJbbjunoLogo {color} />
		</span>
	{/if}
</a>

<style lang="scss">
	a,
	span {
		display: inline-flex;
	}
</style>
