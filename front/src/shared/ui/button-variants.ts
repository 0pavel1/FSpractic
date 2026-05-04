import { tv } from "tailwind-variants";

export const buttonVariants = tv({
  base: "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  variants: {
    variant: {
      default: "bg-accent text-white hover:bg-accent/90",
      destructive: "bg-red-500 text-stone-50 hover:bg-red-500/90",
      outline:
        "border border-stone-300 bg-transparent hover:bg-stone-100 hover:text-stone-900",
      secondary: "bg-stone-200 text-stone-900 hover:bg-stone-200/80",
      ghost: "hover:bg-stone-200 hover:text-stone-900",
      link: "text-stone-900 underline-offset-4 hover:underline",
    },
    size: {
      default: "h-10 px-4 py-2",
      sm: "h-9 rounded-md px-3",
      lg: "h-11 rounded-md px-8",
      icon: "h-10 w-10",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});
