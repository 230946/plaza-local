"use client";

import { MenuPhotoReader } from "@/components/MenuPhotoReader";
import { addProducts, readMenuPhoto } from "./actions";

/** En el panel: foto del menú → productos guardados de una vez. */
export function MenuImport({ slug }: { slug: string }) {
  return (
    <MenuPhotoReader
      read={(fd) => readMenuPhoto(slug, fd)}
      onConfirm={async (items) => {
        const r = await addProducts(slug, items);
        return r.error;
      }}
    />
  );
}
