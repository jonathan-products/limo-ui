import { useState } from "react"
import { ImageCropper, type ImageCrop } from "@limo-ui/react"

export default function Example() {
  const [crop, setCrop] = useState<ImageCrop>()
  return (
    <div>
      <ImageCropper
        src="./photos/lake.jpg"
        alt="Boathouse on a mountain lake"
        aspect={1.5}
        onCrop={setCrop}
      />
      {crop && (
        <output>
          {crop.width} × {crop.height} px at {crop.x}, {crop.y}
        </output>
      )}
    </div>
  )
}
