import { CreditCard, Wallet } from "lucide-react"
import { useState } from "react"
import { PaymentMethodPicker } from "@limo-ui/react"

const methods = [
  {
    id: "visa",
    label: "Visa",
    lastFour: "7021",
    detail: "Expires Apr 2029",
    icon: <CreditCard size={16} />,
  },
  { id: "account", label: "Bank account", lastFour: "0930", icon: <Wallet size={16} /> },
]

export default function Example() {
  const [method, setMethod] = useState<string | null>("visa")
  return <PaymentMethodPicker methods={methods} value={method} onValueChange={setMethod} />
}
