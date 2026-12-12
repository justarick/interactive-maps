import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo } from "react";
import { db } from "./db";

/** Object-URL für ein gespeichertes Bild; wird beim Unmount freigegeben. */
export function useImageUrl(imageId: string | undefined): string | undefined {
  const record = useLiveQuery(() => (imageId ? db.images.get(imageId) : undefined), [imageId]);
  const url = useMemo(() => (record ? URL.createObjectURL(record.blob) : undefined), [record]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}
