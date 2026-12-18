export function hexColor(input: string | undefined) {
  if (input && /^#[0-9a-f]{6}$/i.test(input)) return input.toLowerCase()
  if (input && /^#[0-9a-f]{3}$/i.test(input))
    return (
      "#" +
      [...input.slice(1)]
        .map((digit) => digit.repeat(2))
        .join("")
        .toLowerCase()
    )
  return undefined
}
