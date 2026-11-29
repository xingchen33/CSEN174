// The card markup used by the original card UI.  Keeping this in one place
// makes cards rendered in the game use the same structure and CSS as cards
// rendered elsewhere in the project.

function addClasses(element, ...classes) {
  element.classList.add(...classes);
  return element;
}

function cardItem(cardBase, name) {
  if (name === "base") return cardBase;
  if (name === "contents")
    return cardBase.querySelector(".card-front-contents");
  return cardBase.querySelector(`.card-${name}`);
}

export function generateVisualCard(card) {
  const base = addClasses(document.createElement("div"), "card-base");
  base.id = String(card.id);

  const contents = addClasses(
    document.createElement("div"),
    "card-front-contents",
    "card-item",
  );
  const name = addClasses(
    document.createElement("div"),
    "card-name",
    "card-item",
  );
  const image = addClasses(
    document.createElement("img"),
    "card-image",
    "card-item",
  );
  const type = addClasses(
    document.createElement("div"),
    "card-type",
    "card-item",
  );
  const description = addClasses(
    document.createElement("div"),
    "card-description",
    "card-item",
  );
  const energy = addClasses(
    document.createElement("div"),
    "card-energy",
    "card-item",
  );
  contents.append(name, image, type, description, energy);
  base.append(contents);

  name.textContent = card.name;
  description.replaceChildren();
  if (card.counters) {
    const counter = document.createElement("strong");
    const targetMarker = card.counters.requiresTarget ? "? " : "";
    counter.textContent = `Counter: ${targetMarker}${card.counters.trigger}.`;
    description.appendChild(counter);
    description.appendChild(document.createElement("br"));
  }
  description.appendChild(document.createTextNode(card.getDescription()));
  energy.textContent = card.getEnergy();
  if (card.type === "l") {
    energy.hidden = true;
  }
  const typeLabel =
    { r: "Ritual", s: "Spell", l: "Logic" }[card.type] ?? card.type;
  type.textContent = card.tags?.attribute
    ? `${typeLabel}, ${card.tags.attribute}`
    : typeLabel;
  image.src = card.getImage();
  const customization = card.customization ?? {};
  for (const elementName of [
    "name",
    "type",
    "description",
    "energy",
  ]) {
    const element = cardItem(base, elementName);
    for (const [modification, value] of Object.entries(
      customization[elementName] ?? {},
    )) {
      if (modification === "bg-color") element.style.background = value;
      if (modification === "text-color") element.style.color = value;
      if (modification === "b-color") element.style.borderColor = value;
    }
  }

  // A hand card is playable.
  base.classList.add("card-selectable");

  base.addEventListener('mouseenter', ()=> {
    let flipSound = new Audio('./assets/flip2.mp3')
    flipSound.volume = Math.floor(Math.random() * 3)/10 + 0.5
    flipSound.play();
  })

  return base;
}

export function playCardVisual(cardElement) {
  cardElement.hidden = false;
  cardElement.classList.add("card-selectable");
}
