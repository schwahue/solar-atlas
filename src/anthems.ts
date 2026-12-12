// Keys match the bundled Natural Earth country names.
export const anthems = new Map<string, { title: string; code: string }>([
  ["Brunei", { title: "Allah Peliharakan Sultan", code: "bn" }],
  ["Cambodia", { title: "Nokor Reach", code: "kh" }],
  ["Indonesia", { title: "Indonesia Raya", code: "id" }],
  ["Laos", { title: "Pheng Xat Lao", code: "la" }],
  ["Malaysia", { title: "Negaraku", code: "my" }],
  ["Myanmar", { title: "Kaba Ma Kyei", code: "mm" }],
  ["Philippines", { title: "Lupang Hinirang", code: "ph" }],
  ["Singapore", { title: "Majulah Singapura", code: "sg" }],
  ["Thailand", { title: "Phleng Chat Thai", code: "th" }],
  ["East Timor", { title: "Pátria", code: "tl" }],
  ["Vietnam", { title: "Tiến Quân Ca", code: "vn" }],
]);

export function countryLabel(name: string) {
  return name === "East Timor" ? "Timor-Leste" : name;
}

export function createAnthemPlayer() {
  const dialog = document.querySelector<HTMLDialogElement>("#anthem")!;
  const heading = dialog.querySelector<HTMLElement>("#anthem-heading")!;
  const audio = dialog.querySelector("audio")!;
  const title = dialog.querySelector<HTMLElement>("#anthem-title")!;
  const error = dialog.querySelector<HTMLElement>('[role="status"]')!;

  function open(name: string) {
    const anthem = anthems.get(name);
    if (!anthem) return;
    heading.textContent = countryLabel(name);
    title.textContent = anthem.title;
    error.hidden = true;
    audio.src = "/assets/anthems/" + anthem.code + ".mp3";
    dialog.showModal();
  }

  audio.onerror = () => { error.hidden = !audio.hasAttribute("src"); };
  dialog.querySelector<HTMLButtonElement>("#retry-audio")!.onclick = () => {
    error.hidden = true;
    audio.load();
  };
  dialog.onclose = () => {
    if (dialog.open) return; // A new recording opened before the queued close event.
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  };

  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const outside = (event: PointerEvent) => {
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", event => { pressedOutside = outside(event); });
    dialog.addEventListener("pointerup", event => {
      if (pressedOutside && outside(event)) dialog.close();
    });
  }
  return { open, dialog };
}
