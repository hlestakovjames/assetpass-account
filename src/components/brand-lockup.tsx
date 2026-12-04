import Image from "next/image";
import Link from "next/link";

export default function BrandLockup() {
  return (
    <Link href="/" aria-label="AssetPass Account Center home" className="inline-flex min-w-0 items-center gap-3">
      <Image
        src="/brand/assetpass-wordmark.png"
        alt="AssetPass"
        width={220}
        height={64}
        priority
        className="h-9 w-auto max-w-[min(48vw,190px)] object-contain object-left"
      />
      <span aria-hidden="true" className="h-7 w-px shrink-0 bg-slate-200" />
      <span className="whitespace-nowrap text-sm font-medium text-slate-500">Account Center</span>
    </Link>
  );
}
