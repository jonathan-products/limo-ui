import { AvatarGroup } from "@limo-ui/react"

export default function Example() {
  return <AvatarGroup label="Project contributors" max={3} avatars={[
    { name: "Inez Park", fallback: "IP" },
    { name: "Remi Flores", fallback: "RF" },
    { name: "Mika Chen", fallback: "MC" },
    { name: "Eli Wilson", fallback: "EW" },
  ]} />
}
