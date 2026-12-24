// Aperçu sur le Mac des cartes et widgets de l'iPhone : lit les dessins sortis de dessin.mjs et les pose avec SwiftUI (mêmes piles, mêmes
// polices que l'iPhone). C'est un aperçu, pas l'iPhone : les barres et anneaux y sont redessinés à la main, le reste suit les mêmes règles.
// swiftc -O apercu.swift -o apercu && ./apercu dessins.json dossier-de-sortie
import AppKit
import SwiftUI

typealias J = [String: Any]
func num(_ x: Any?) -> CGFloat? { (x as? NSNumber).map { CGFloat(truncating: $0) } }
func couleur(_ x: Any?) -> Color {
  if let d = x as? J { return couleur(d["color"]) }
  guard var s = x as? String else { return .clear }
  if s == "transparent" || s == "clear" { return .clear }
  if s.hasPrefix("#") { s.removeFirst() }
  let v = UInt64(s, radix: 16) ?? 0, a = s.count == 8
  let r = a ? (v >> 24) & 255 : (v >> 16) & 255, g = a ? (v >> 16) & 255 : (v >> 8) & 255, b = a ? (v >> 8) & 255 : v & 255
  return Color(.sRGB, red: Double(r) / 255, green: Double(g) / 255, blue: Double(b) / 255, opacity: a ? Double(v & 255) / 255 : 1)
}
func align(_ x: Any?) -> Alignment {
  switch x as? String { case "leading": .leading; case "trailing": .trailing; case "top": .top; case "bottom": .bottom; case "topLeading": .topLeading; case "topTrailing": .topTrailing; case "bottomLeading": .bottomLeading; case "bottomTrailing": .bottomTrailing; default: .center }
}
func forme(_ m: J) -> AnyShape {
  switch m["shape"] as? String { case "roundedRectangle": AnyShape(RoundedRectangle(cornerRadius: num(m["cornerRadius"]) ?? 8)); case "capsule": AnyShape(Capsule()); case "circle": AnyShape(Circle()); default: AnyShape(Rectangle()) }
}
func date(_ x: Any?) -> Date { Date(timeIntervalSince1970: Double(num(x) ?? 0) / 1000) }
func police(_ m: J) -> Font {
  let w: Font.Weight = switch m["weight"] as? String { case "bold": .bold; case "semibold": .semibold; case "medium": .medium; case "heavy": .heavy; default: .regular }
  return .system(size: num(m["size"]) ?? 17, weight: w)
}
func enfants(_ x: Any?) -> [J] {
  if let a = x as? [Any] { return a.flatMap { enfants($0) } }
  if let d = x as? J { return [d] }
  return []
}
// tailles demandées par une dimension : null = infini (JSON ne connaît pas l'infini)
func dim(_ m: J, _ k: String) -> CGFloat? { guard let v = m[k] else { return nil }; return v is NSNull ? .infinity : num(v) }

func habille(_ v: AnyView, _ mods: Any?) -> AnyView {
  var v = v
  for m in (mods as? [J]) ?? [] {
    switch m["$type"] as? String {
    case "padding":
      let a = num(m["all"]) ?? 0, h = num(m["horizontal"]) ?? a, w = num(m["vertical"]) ?? a
      v = AnyView(v.padding(EdgeInsets(top: num(m["top"]) ?? w, leading: num(m["leading"]) ?? h, bottom: num(m["bottom"]) ?? w, trailing: num(m["trailing"]) ?? h)))
    case "frame":
      if m["width"] != nil || m["height"] != nil { v = AnyView(v.frame(width: dim(m, "width"), height: dim(m, "height"), alignment: align(m["alignment"]))) }
      else { v = AnyView(v.frame(minWidth: dim(m, "minWidth"), maxWidth: dim(m, "maxWidth"), minHeight: dim(m, "minHeight"), maxHeight: dim(m, "maxHeight"), alignment: align(m["alignment"]))) }
    case "background": v = m["shape"] == nil ? AnyView(v.background(couleur(m["style"]))) : AnyView(v.background(couleur(m["style"]), in: forme(m)))
    case "activityBackgroundTint", "containerBackground": break // posé par la carte elle-même
    case "font": v = AnyView(v.font(police(m)))
    case "foregroundStyle", "foregroundColor": v = AnyView(v.foregroundStyle(couleur(m["style"] ?? m["color"])))
    case "monospacedDigit": v = AnyView(v.monospacedDigit())
    case "kerning": v = AnyView(v.kerning(num(m["value"]) ?? 0))
    case "lineLimit": v = AnyView(v.lineLimit(num(m["limit"]).map { Int($0) }))
    case "minimumScaleFactor": v = AnyView(v.minimumScaleFactor(num(m["factor"]) ?? 1))
    case "multilineTextAlignment": v = AnyView(v.multilineTextAlignment((m["alignment"] as? String) == "trailing" ? .trailing : (m["alignment"] as? String) == "center" ? .center : .leading))
    case "lineSpacing": v = AnyView(v.lineSpacing(num(m["value"]) ?? 0))
    case "hidden": if (m["hidden"] as? Bool) ?? true { v = AnyView(v.hidden()) }
    case "opacity": v = AnyView(v.opacity(Double(num(m["value"]) ?? 1)))
    case "fixedSize": v = AnyView(v.fixedSize(horizontal: (m["horizontal"] as? Bool) ?? true, vertical: (m["vertical"] as? Bool) ?? true))
    case "layoutPriority": v = AnyView(v.layoutPriority(Double(num(m["priority"]) ?? 0)))
    case "clipped": v = AnyView(v.clipped())
    case "clipShape": v = AnyView(v.clipShape(forme(m)))
    case "strokeBorder": v = AnyView(v.overlay(forme(m).stroke(couleur(m["content"]), lineWidth: num((m["style"] as? J)?["lineWidth"]) ?? 1)))
    case "scaleEffect": if let x = num(m["x"]), x == (num(m["y"]) ?? x) { v = AnyView(v.scaleEffect(x)) } // seulement l'anneau agrandi (la barre étirée est redessinée ici)
    case "offset": v = AnyView(v.offset(x: num(m["x"]) ?? 0, y: num(m["y"]) ?? 0))
    default: break // rien à voir à l'image : VoiceOver, style de bouton, teinte…
    }
  }
  return v
}
func teinte(_ mods: Any?) -> Color { for m in (mods as? [J]) ?? [] where m["$type"] as? String == "tint" { return couleur(m["style"] ?? m["tint"] ?? m["color"]) }; return .blue }
func rond(_ mods: Any?) -> Bool { ((mods as? [J]) ?? []).contains { ($0["$type"] as? String) == "progressViewStyle" && ($0["style"] as? String) == "circular" || ($0["$type"] as? String) == "gaugeStyle" } }

@MainActor func vue(_ n: J) -> AnyView {
  let p = n["props"] as? J ?? [:], e = enfants(p["children"]), mods = p["modifiers"], sp = num(p["spacing"])
  func pile() -> some View { ForEach(Array(e.enumerated()), id: \.offset) { vue($0.element) } }
  let v: AnyView
  switch n["type"] as? String {
  case "TextView":
    if let i = p["timerInterval"] as? J { v = AnyView(Text(timerInterval: date(i["lower"])...date(i["upper"]), countsDown: (p["countsDown"] as? Bool) ?? true)) }
    else if !e.isEmpty { v = AnyView(e.reduce(Text(p["text"] as? String ?? "")) { t, c in let q = c["props"] as? J ?? [:]; var x = Text(q["text"] as? String ?? ""); for m in (q["modifiers"] as? [J]) ?? [] { if m["$type"] as? String == "font" { x = x.font(police(m)) }; if m["$type"] as? String == "foregroundStyle" { x = x.foregroundColor(couleur(m["style"])) } }; return t + x }) }
    else { v = AnyView(Text(p["text"] as? String ?? "")) }
  case "HStackView":
    let a: VerticalAlignment = switch p["alignment"] as? String { case "top": .top; case "bottom": .bottom; case "firstTextBaseline": .firstTextBaseline; case "lastTextBaseline": .lastTextBaseline; default: .center }
    v = AnyView(HStack(alignment: a, spacing: sp) { pile() })
  case "VStackView":
    let a: HorizontalAlignment = switch p["alignment"] as? String { case "leading": .leading; case "trailing": .trailing; default: .center }
    v = AnyView(VStack(alignment: a, spacing: sp) { pile() })
  case "ZStackView": v = AnyView(ZStack(alignment: align(p["alignment"])) { pile() })
  case "OverlayView":
    let slot = e.first { $0["type"] as? String == "SlotView" }, base = e.filter { $0["type"] as? String != "SlotView" }
    v = AnyView(ZStack { ForEach(Array(base.enumerated()), id: \.offset) { vue($0.element) } }.overlay(alignment: align(p["alignment"])) { ForEach(Array(enfants((slot?["props"] as? J)?["children"]).enumerated()), id: \.offset) { vue($0.element) } })
  case "ImageView":
    if let s = p["systemName"] as? String { if NSImage(systemSymbolName: s, accessibilityDescription: nil) == nil { print("  symbole inconnu : \(s)") }; v = AnyView(Image(systemName: s)) }
    else if let u = p["uiImage"] as? String, let url = URL(string: u), let i = NSImage(contentsOf: url) { v = AnyView(Image(nsImage: i).resizable()) } else { v = AnyView(EmptyView()) }
  case "ProgressView", "GaugeView":
    var f = num(p["value"]) ?? 0
    if let i = p["timerInterval"] as? J { let a = date(i["lower"]), b = date(i["upper"]); f = max(0, min(1, Date().timeIntervalSince(a) / max(1, b.timeIntervalSince(a)))); if (p["countsDown"] as? Bool) ?? true { f = 1 - f } }
    if let hi = num(p["max"]), hi > 0 { f = f / hi }
    let c = teinte(mods)
    v = rond(mods) ? AnyView(ZStack { Circle().stroke(c.opacity(0.28), lineWidth: 3); Circle().trim(from: 0, to: f).stroke(c, style: .init(lineWidth: 3, lineCap: .round)).rotationEffect(.degrees(-90)); if n["type"] as? String == "GaugeView" { ForEach(Array(enfants(p["currentValueLabel"]).enumerated()), id: \.offset) { vue($0.element) } } }.padding(1.5))
      : AnyView(GeometryReader { g in Capsule().fill(c).frame(width: g.size.width * f) }.frame(height: 6))
  case "SpacerView": v = AnyView(Spacer(minLength: num(p["minLength"])))
  case "DividerView": v = AnyView(Divider())
  case "CircleView": v = AnyView(Circle())
  case "CapsuleView": v = AnyView(Capsule())
  case "RectangleView": v = AnyView(Rectangle())
  case "RoundedRectangleView": v = AnyView(RoundedRectangle(cornerRadius: num(p["cornerRadius"]) ?? 8))
  case "AccessoryWidgetBackgroundView": v = AnyView(Circle().fill(.white.opacity(0.18)))
  case "Button", "LinkView": v = p["label"] != nil ? AnyView(Text(p["label"] as? String ?? "")) : AnyView(ZStack { pile() })
  case "react.fragment": v = AnyView(ForEach(Array(e.enumerated()), id: \.offset) { vue($0.element) })
  default: print("  composant inconnu : \(n["type"] ?? "?")"); v = AnyView(Text("?").foregroundStyle(.red))
  }
  return habille(v, mods)
}

@main struct Apercu {
  @MainActor static func main() {
    let a = CommandLine.arguments, L = try! JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: a[1]))) as! [J]
    // une ligne par dessin : nom, taille naturelle ; la carte de l'écran verrouillé est coupée par l'iPhone à 160 points
    for d in L {
      let nom = d["nom"] as! String, w = num(d["w"])!, h = num(d["h"]), max = num(d["max"]), fond = couleur(d["fond"]), r = num(d["rayon"]) ?? 22, marge = num(d["marge"]) ?? 0
      let corps = vue(d["n"] as! J).foregroundStyle(.white)
      let mes = NSHostingController(rootView: corps.frame(width: w - marge * 2)).sizeThatFits(in: CGSize(width: w - marge * 2, height: h == nil ? 4000 : 1)).height + marge * 2 // widget : la plus petite hauteur possible, sans couper de ligne
      let limite = max ?? h ?? .infinity; print("\(mes > limite + 0.5 ? "TROP HAUT" : "ok       ") \(nom) : \(Int(mes.rounded())) / \(limite == .infinity ? "—" : "\(Int(limite))")")
      let R = ImageRenderer(content: corps.padding(marge).frame(width: w, height: h, alignment: .topLeading).background(fond).clipShape(RoundedRectangle(cornerRadius: r)).padding(10).background(Color(white: 0.55)).environment(\.colorScheme, .dark)); R.scale = 2
      if let i = R.nsImage, let t = i.tiffRepresentation, let b = NSBitmapImageRep(data: t) { try? b.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[2]).appendingPathComponent("\(nom).png")) }
    }
  }
}
