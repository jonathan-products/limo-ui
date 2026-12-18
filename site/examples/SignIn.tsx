import { SignIn } from "@limo-ui/react"

export default function Example() {
  return <SignIn defaultEmail="mila@example.com" onSubmit={({ password }) => password === "studio-demo"} />
}
