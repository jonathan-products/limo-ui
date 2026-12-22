import { useEffect, type RefObject } from "react"

export function effectRadius(radius: number | string | undefined) {
  if (typeof radius === "number") return Math.max(0, Number.isFinite(radius) ? radius : 0) + "px"
  const value = radius?.trim()
  // Serialized custom properties must occupy a single CSS declaration.
  return value && !/[;{}]|\/\*/.test(value) ? value : undefined
}

export function useEffectBounds(root: RefObject<HTMLDivElement | null>, radius: string | undefined) {
  useEffect(() => {
    const node = root.current
    const win = node?.ownerDocument.defaultView
    if (!node || !win) return
    const wrapper = node
    const view = win

    const properties = ["--limo-effect-measured-radius", "--limo-effect-inset"] as const
    function write(property: (typeof properties)[number], value: string) {
      if (wrapper.style.getPropertyValue(property) !== value) wrapper.style.setProperty(property, value)
    }

    let surface: Element | undefined
    const size = typeof view.ResizeObserver === "function" ? new view.ResizeObserver(sync) : undefined
    const attributes = new view.MutationObserver(sync)
    function sync() {
      const child = Array.from(wrapper.children).find((node) => !node.hasAttribute("data-limo-effect"))
      if (child !== surface) {
        if (surface) size?.unobserve(surface)
        attributes.disconnect()
        surface = child
        if (surface) {
          size?.observe(surface)
          attributes.observe(surface, { attributes: true })
        }
      }
      const measured =
        (surface && radius === undefined ? view.getComputedStyle(surface).borderRadius : "") || "0px"
      write("--limo-effect-measured-radius", measured)
      if (!surface) {
        write("--limo-effect-inset", "0px")
        return
      }
      // Leave the host in its normal flow. A compact button may be narrower than its wrapper.
      const host = wrapper.getBoundingClientRect()
      const box = surface.getBoundingClientRect()
      // Client rectangles include shared ancestor transforms, but CSS insets are in layout pixels.
      const scaleX = host.width && wrapper.offsetWidth ? host.width / wrapper.offsetWidth : 1
      const scaleY = host.height && wrapper.offsetHeight ? host.height / wrapper.offsetHeight : 1
      const style = view.getComputedStyle(wrapper)
      const borders = [
        style.borderTopWidth,
        style.borderRightWidth,
        style.borderBottomWidth,
        style.borderLeftWidth,
      ]
      const insets = [
        (box.top - host.top) / scaleY,
        (host.right - box.right) / scaleX,
        (host.bottom - box.bottom) / scaleY,
        (box.left - host.left) / scaleX,
      ].map((distance, index) => distance - (Number.parseFloat(borders[index]) || 0) + "px")
      write("--limo-effect-inset", insets.join(" "))
    }

    const children = new view.MutationObserver(sync)
    children.observe(wrapper, { childList: true, attributes: true })
    for (let ancestor = wrapper.parentElement; ancestor; ancestor = ancestor.parentElement) {
      children.observe(ancestor, { attributes: true })
    }
    size?.observe(wrapper)
    view.addEventListener("resize", sync)
    sync()
    return () => {
      children.disconnect()
      attributes.disconnect()
      size?.disconnect()
      view.removeEventListener("resize", sync)
      properties.forEach((property) => wrapper.style.removeProperty(property))
    }
  }, [root, radius])
}
