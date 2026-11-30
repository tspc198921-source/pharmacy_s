import { Pill } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProductImage({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  if (!src)
    return (
      <div className={cn("grid place-items-center bg-secondary text-primary/50", className)} role="img" aria-label={alt}>
        <Pill className="size-12" aria-hidden />
      </div>
    );
  return <img src={src} alt={alt} loading="lazy" className={cn("object-cover", className)} />;
}
