import { copy } from "./copy"

// Fictional field notes. Imports may override these swatches with validated six-digit colors.
export const palettes = [
  {
    title: "Coastal color palette",
    prompt: "Build a coastal palette for a travel journal. Include the CSS variables.",
    match: /coast|sea|ocean|beach|blue|水|海/i,
    name: "Coast",
    notes: "A strip of Atlantic blue, chalk cliffs and a single orange buoy just past the breakers.",
    advice:
      "Use deep blue for headlines, mist for page backgrounds and coral for the small details that mark a place on the map.",
    colors: ["#173B50", "#478799", "#A0C8C4", "#F3EAD9", "#EE815D"],
  },
  {
    title: "Woodland cabin interiors",
    prompt: "Give me a forest palette for a cabin rental page.",
    match: /forest|wood|green|cabin|tree|林|绿/i,
    name: "Forest",
    notes: "Fir needles and pale lichen against the cedar door of a hillside cabin.",
    advice:
      "Pair fir green headings with a pale linen background. Save the warm cedar accent for booking links and map pins.",
    colors: ["#203D32", "#497459", "#ABBE94", "#F5EBD4", "#C37343"],
  },
  {
    title: "Twilight poster series",
    prompt: "Make a twilight concert poster feel more intimate.",
    match: /night|twilight|purple|concert|dark|夜|紫|暮色/i,
    name: "Twilight",
    notes: "Violet shadows on the stage curtains and a pool of light at the microphone.",
    advice:
      "Lay the title in pale lilac over the darkest violet. Use the pink accent for the show date and seat numbers.",
    colors: ["#292345", "#57508C", "#A799D4", "#F1E8FD", "#F586AE"],
  },
  {
    title: "Apricot jam packaging",
    prompt: "Pick summer orchard colors for a fruit label.",
    match: /warm|summer|fruit|orange|apricot|sun|暖|橙|果园|杏/i,
    name: "Orchard",
    notes: "Ripe apricots resting on folded cream paper with a few leaves still attached.",
    advice:
      "Print the name in cocoa on cream paper. Give the apricot illustration most of the label and tuck a leaf beside it.",
    colors: ["#4A2926", "#BB492E", "#FFB46B", "#FFF0CF", "#718248"],
  },
  {
    title: "Clay studio identity",
    prompt: "Find earthy tones for a ceramics studio.",
    match: /clay|earth|ceramic|sand|desert|陶|沙/i,
    name: "Clay",
    notes: "Terracotta pots drying on sand with a test tile of pale blue glaze.",
    advice:
      "Let the sand tones carry the gallery. Set captions in umber and reserve the glaze blue for selected pieces.",
    colors: ["#482E29", "#A2543D", "#D79C75", "#F2DEBF", "#89BFC5"],
  },
  {
    title: "Rose garden invitations",
    prompt: "Create a floral invitation in muted pinks.",
    match: /pink|rose|floral|garden|flower|花|粉/i,
    name: "Garden",
    notes: "Blush petals pressed inside a notebook, with a single stem in grey green.",
    advice:
      "Set the names in plum over blush paper. Use sage sparingly for the border and small botanical ornaments.",
    colors: ["#572E42", "#B45475", "#E4A1AA", "#FCE5DF", "#7C9886"],
  },
  {
    title: "Monochrome photo book",
    prompt: "Keep a photo book neutral with one bold accent.",
    match: /neutral|mono|black|white|photo|黑|白/i,
    name: "Graphite",
    notes: "Soft pencil, printer’s ink and a red registration mark in the margin.",
    advice:
      "Frame the photographs in warm white with charcoal captions. Use red for folios and the spine number.",
    colors: ["#28282A", "#656568", "#BDBBB6", "#F6F4EF", "#EB493A"],
  },
]

export const roles = ["Ink", "Primary", "Soft", "Paper", "Accent"]
export type Format = "CSS" | "JSON"

export type PaletteFile = { name: string; values: readonly string[] }

export async function readPalette(file: File): Promise<PaletteFile> {
  if (!/\.(css|json|txt)$/i.test(file.name)) throw new Error("Choose a CSS, JSON or TXT palette.")
  if (file.size > 32768) throw new Error("Choose a palette of 32 KB or less.")
  const text = await file.text().catch(() => {
    throw new Error("Could not read the palette. Try another file.")
  })
  const matches = text.toUpperCase().match(/#[0-9A-F]{6}\b/g)
  if (!matches) throw new Error("Include a six-digit hex color such as #137A65.")
  return { name: file.name, values: Array.from(new Set(matches)).slice(0, 5) }
}

export function matchPalette(prompt: string) {
  // Recognize the localized canned suggestions before broader keyword matching.
  return (
    palettes.find((item) => prompt === item.prompt || prompt === copy("zh-CN", item.prompt)) ??
    palettes.find((item) => item.match.test(prompt))
  )
}

export function buildReply(prompt: string, format: Format, revision: number, file?: PaletteFile) {
  const match = matchPalette(prompt)
  const canonical =
    prompt === copy("zh-CN", "Build a palette from these colors.")
      ? "Build a palette from these colors."
      : prompt
  const index = Array.from(canonical).reduce((sum, c) => sum + c.charCodeAt(0), 0) % palettes.length
  const palette = match ?? palettes[index]
  // A single supplied swatch is the accent. A full set follows the displayed role order.
  const imported =
    file?.values.length === 5
      ? file.values
      : [undefined, file?.values[1], file?.values[2], file?.values[3], file?.values[0]]
  const colors = palette.colors.map((hex, i) => ({
    label: roles[i],
    hex: imported[i] ?? (revision % 2 && (i === 1 || i === 2) ? palette.colors[3 - i] : hex),
  }))
  const code =
    format === "JSON"
      ? JSON.stringify(Object.fromEntries(colors.map((c) => [c.label.toLowerCase(), c.hex])), null, 2)
      : [":root {", ...colors.map((c) => "  --" + c.label.toLowerCase() + ": " + c.hex + ";"), "}"].join(
          "\n",
        )
  const intro = !match ? "I can only suggest palettes here. Try " + palette.name + ". " : ""
  const text = file
    ? file.values.length === 5
      ? "I mapped the five colors in your file to ink, primary, soft, paper and accent, in order."
      : "I used " +
        file.values[0] +
        " as the accent and filled the missing roles from the " +
        palette.name +
        " collection."
    : intro + (revision % 2 ? "For a lighter primary, I swapped the two midtones. " : "") + palette.advice
  return { palette, colors, code, format, text, words: text.match(/\S+\s*/g) ?? [] }
}
