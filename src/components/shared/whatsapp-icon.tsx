import Image from "next/image";

export function WhatsappIcon({ size = 16, className }: { size?: number; className?: string }) {
  // next/image serves a few-KB resized copy and lazy-loads it (the source PNG is 40 KB).
  return <Image src="/whatsapp.png" alt="" width={size} height={size} className={className} />;
}
