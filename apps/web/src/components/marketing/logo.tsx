import { brand } from "@/lib/brand";
import { Blossom } from "./blossom";

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-display text-2xl font-semibold">
      <Blossom />
      {brand.name}
    </span>
  );
}
