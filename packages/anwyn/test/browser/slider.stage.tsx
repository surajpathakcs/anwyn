import type { ReactElement } from "react";
import { RangeSlider, Slider } from "../../dist/slider.js";

export function Stage(): ReactElement {
  return (
    <div style={{ width: 320, padding: 48 }}>
      <Slider label="Warmth" marks={[50]} />
      <RangeSlider label="Price" defaultValue={[20, 80]} />
    </div>
  );
}
