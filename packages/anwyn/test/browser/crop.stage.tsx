import { useEffect, useRef, useState, type ReactElement, type RefObject } from "react";
import { Crop, type CropArea, type CropProps } from "../../dist/crop.js";

export interface Cut {
  area: CropArea;
  width: number;
  height: number;
  /** The result's middle pixel, red, green and blue. */
  middle: number[];
}

/** 800 by 400: the left half red, the right half blue. */
function paint(): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = 800;
  canvas.height = 400;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.fillStyle = "#c80000";
  context.fillRect(0, 0, 400, 400);
  context.fillStyle = "#0000c8";
  context.fillRect(400, 0, 400, 400);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no blob"))));
  });
}

async function read(blob: Blob, area: CropArea): Promise<Cut> {
  const picture = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = picture.width;
  canvas.height = picture.height;
  const context = canvas.getContext("2d");
  context?.drawImage(picture, 0, 0);
  const data = context?.getImageData(picture.width / 2, picture.height / 2, 1, 1).data;
  return { area, width: picture.width, height: picture.height, middle: [...(data ?? [])].slice(0, 3) };
}

/** `flies` gives the result somewhere to land. What came out is left on the body as data-cut. */
export function Stage({ flies, ...props }: Partial<CropProps> & { flies?: boolean }): ReactElement | null {
  const [photo, setPhoto] = useState<Blob>();
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    delete document.body.dataset.cut;
    void paint().then(setPhoto);
  }, []);
  if (!photo) return null;
  return (
    <>
      <div ref={target} id="target" style={{ width: 64, height: 64, borderRadius: "50%", background: "#999" }} />
      <Crop
        {...props}
        src={photo}
        alt="Two colours"
        into={flies ? (target as RefObject<HTMLElement | null>) : undefined}
        onDone={(blob, area) => {
          void read(blob, area).then((cut) => (document.body.dataset.cut = JSON.stringify(cut)));
        }}
      />
    </>
  );
}
