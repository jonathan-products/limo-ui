import { FileDropzone } from "@limo-ui/react"

export default function Example() {
  return (
    <FileDropzone
      accept="image/*,.pdf"
      maxFiles={3}
      maxSize={5 * 1024 * 1024}
      description="Images or PDFs, up to 5 MB each"
    />
  )
}
