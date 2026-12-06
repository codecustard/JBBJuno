<!-- jbbjuno wordmark: the starburst seal and the name. MIT, same as the rest of this fork. -->
<script lang="ts">
	interface Props {
		color?: 'lavender' | 'white';
	}

	let { color = 'lavender' }: Props = $props();
</script>

<svg
	class:white={color === 'white'}
	aria-hidden="true"
	viewBox="0 0 1000 220"
	xmlns="http://www.w3.org/2000/svg"
	><g transform="scale(2.2)"
		><polygon
			points="50.00,1.00 58.19,8.81 68.75,4.73 73.33,15.08 84.65,15.35 84.92,26.67 95.27,31.25 91.19,41.81 99.00,50.00 91.19,58.19 95.27,68.75 84.92,73.33 84.65,84.65 73.33,84.92 68.75,95.27 58.19,91.19 50.00,99.00 41.81,91.19 31.25,95.27 26.67,84.92 15.35,84.65 15.08,73.33 4.73,68.75 8.81,58.19 1.00,50.00 8.81,41.81 4.73,31.25 15.08,26.67 15.35,15.35 26.67,15.08 31.25,4.73 41.81,8.81"
		/><circle class="icon-jbbjuno-accent" cx="50" cy="50" r="30" /></g
	><text
		font-size="200"
		font-weight="800"
		lengthAdjust="spacingAndGlyphs"
		textLength="730"
		x="255"
		y="166">jbbjuno</text
	></svg
>

<style lang="scss">
	@use '../../styles/mixins/media';

	svg {
		width: calc(2 * var(--padding-8x));
		font-family: inherit;
	}

	.white {
		--logo-color: #fff;
	}

	.icon-jbbjuno-accent {
		fill: var(--logo-color, var(--color-primary));
	}

	@include media.dark-theme {
		svg {
			fill: var(--text-color);
			--logo-color: var(--color-primary);
		}

		.white {
			--logo-color: var(--color-primary);
		}
	}
</style>
