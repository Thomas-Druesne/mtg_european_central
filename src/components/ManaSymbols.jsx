// Remplace {W}, {2}, {T}… par les symboles de mana Scryfall (classe CSS « mana » pour la taille).
export default function ManaSymbols({ text }) {
  return text.split(/(\{[^}]+\})/).map((part, i) =>
    /^\{[^}]+\}$/.test(part) ? (
      <img key={i} className="mana" src={`https://svgs.scryfall.io/card-symbols/${part.slice(1, -1).replace('/', '')}.svg`} alt={part} />
    ) : (
      part
    ),
  )
}
