import Image from "next/image";
import { PhotoPicture } from "@/components/ui/Photo";
import { getEntry } from "@/lib/photos/manifest";

// Server component: reads the manifest here so the client HeaderNav never imports it.
// Same 40px round badge as before; the image fills it edge to edge (logo.png carries its own
// terracotta fill, see HeaderNav history), but loads the generated 80/160px variants.
export function Logo() {
  const entry = getEntry("logo");
  return (
    <span className="relative h-10 w-10 overflow-hidden rounded-full">
      {entry ? (
        <PhotoPicture entry={entry} alt="Zenara" sizes="40px" />
      ) : (
        <Image src="/logo.png" alt="Zenara" fill className="object-cover" />
      )}
    </span>
  );
}
