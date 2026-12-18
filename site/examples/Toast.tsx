import { ToastProvider, useToast, Button } from "@limo-ui/react"
function Notify() {
  const toast = useToast()
  return <Button onClick={() => toast.add({ title: "Changes saved", tone: "success" })}>Show toast</Button>
}
export default function Example() {
  return (
    <ToastProvider>
      <Notify />
    </ToastProvider>
  )
}
