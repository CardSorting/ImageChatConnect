import { forwardRef } from "react";
import { Button, ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FloatingActionButtonProps extends Omit<ButtonProps, 'size'> {
  fabSize?: "sm" | "md" | "lg";
  position?: "bottom-right" | "bottom-left" | "top-right" | "top-left";
  magnetic?: boolean;
}

const FloatingActionButton = forwardRef<
  HTMLButtonElement,
  FloatingActionButtonProps
>(({ className, fabSize = "md", position = "bottom-right", magnetic = false, ...props }, ref) => {
  const sizeClasses = {
    sm: "h-12 w-12",
    md: "h-14 w-14", 
    lg: "h-16 w-16"
  };

  const positionClasses = {
    "bottom-right": "fixed bottom-6 right-6",
    "bottom-left": "fixed bottom-6 left-6",
    "top-right": "fixed top-6 right-6",
    "top-left": "fixed top-6 left-6"
  };

  return (
    <Button
      ref={ref}
      className={cn(
        "floating-action rounded-full shadow-2xl z-50 border-0",
        "flux-gradient text-white",
        "hover:scale-110 active:scale-95",
        "transition-all duration-300 ease-out",
        magnetic && "magnetic",
        sizeClasses[fabSize],
        positionClasses[position],
        className
      )}
      {...props}
    />
  );
});

FloatingActionButton.displayName = "FloatingActionButton";

export { FloatingActionButton };