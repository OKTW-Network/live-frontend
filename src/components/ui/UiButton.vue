<script setup>
// shadcn/ui Button look, written with plain Tailwind.
defineProps({
  variant: { type: String, default: 'default' },
  size: { type: String, default: 'default' },
  as: { type: [String, Object], default: 'button' }
})

const base =
  "inline-flex shrink-0 items-center justify-center gap-xs whitespace-nowrap rounded-md text-sm font-medium transition-all outline-none select-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"

const variants = {
  default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90',
  brand: 'bg-brand text-brand-foreground shadow-xs hover:bg-brand/90',
  destructive: 'bg-destructive text-white shadow-xs hover:bg-destructive/90',
  outline:
    'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
  secondary: 'bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80',
  ghost: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50'
}

const sizes = {
  default: 'h-9 px-md has-[>svg]:px-sm',
  sm: 'h-8 px-sm',
  lg: 'h-10 px-lg',
  icon: 'size-9'
}
</script>

<template>
  <component
    :is="as"
    :type="as === 'button' ? 'button' : undefined"
    :class="[base, variants[variant], sizes[size]]"
  >
    <slot />
  </component>
</template>
