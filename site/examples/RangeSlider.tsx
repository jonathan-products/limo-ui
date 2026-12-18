import { RangeSlider } from "@limo-ui/react"

export default function Example() {
  return (
    <RangeSlider
      label="Price range"
      lowerLabel="Minimum price"
      upperLabel="Maximum price"
      defaultValue={[40, 160]}
      min={0}
      max={200}
      step={5}
      minStepsBetweenValues={1}
      locale="en-US"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
    />
  )
}
