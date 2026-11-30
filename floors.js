const studio = document.querySelector("main");
const floors = [...studio.querySelectorAll(".floor")].reverse();
const triggers = [...studio.querySelectorAll(".floor-trigger")];
let activeFloor;
let cursor;

async function loadMask(image) {
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  return { image, width: canvas.width, height: canvas.height, data };
}

function updateHover(masks) {
  const bounds = studio.getBoundingClientRect();
  const x = cursor ? (cursor.clientX - bounds.left) / bounds.width : -1;
  const y = cursor ? (cursor.clientY - bounds.top) / bounds.height : -1;
  let hoveredFloor;

  if (x >= 0 && x < 1 && y >= 0 && y < 1) {
    const trigger = document.elementFromPoint(cursor.clientX, cursor.clientY)?.closest(".floor-trigger");
    hoveredFloor = trigger ? document.getElementById(trigger.dataset.floor) : masks.find(({ width, height, data }) => {
      const pixel = Math.floor(y * height) * width + Math.floor(x * width);
      return data[pixel * 4 + 3] >= 32;
    })?.image;
  }

  if (hoveredFloor === activeFloor) return;
  activeFloor?.classList.remove("is-active");
  hoveredFloor?.classList.add("is-active");
  studio.toggleAttribute("data-active", Boolean(hoveredFloor));
  activeFloor = hoveredFloor;
}

Promise.all(floors.map(loadMask)).then((masks) => {
  studio.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    cursor = event;
    updateHover(masks);
  });
  studio.addEventListener("pointerleave", () => {
    cursor = undefined;
    updateHover(masks);
  });
  window.addEventListener("scroll", () => updateHover(masks), { passive: true });
  window.addEventListener("resize", () => updateHover(masks));
});

for (const trigger of triggers) {
  const dialog = document.getElementById(trigger.getAttribute("aria-controls"));
  trigger.addEventListener("click", () => dialog.showModal());
}

const projectDialog = document.getElementById("project-dialog");
const projectImages = projectDialog.querySelector(".project-images");

function openImagePreview(trigger, title, images) {
  const previews = images.map((image) => {
    const preview = image.cloneNode();
    preview.removeAttribute("id");
    return preview;
  });
  projectImages.replaceChildren(...previews);
  projectDialog.setAttribute("aria-label", title);
  trigger.focus({ preventScroll: true });
  projectDialog.showModal();
  projectDialog.scrollTop = 0;
}

for (const trigger of document.querySelectorAll(".project-trigger")) {
  trigger.addEventListener("click", () => {
    const card = trigger.closest(".modeling-card");
    const images = [...card.querySelectorAll(".modeling-cover, .modeling-gallery img")];
    const additionalImages = card.querySelector("template");
    if (additionalImages) images.push(...additionalImages.content.querySelectorAll("img"));
    openImagePreview(trigger, card.querySelector("h3").textContent, images);
  });
}

const posterDetails = document.querySelector(".ai-poster-button");
posterDetails.addEventListener("click", () => {
  const poster = document.getElementById("ai-poster-image");
  const title = document.getElementById("ai-poster-title");
  openImagePreview(posterDetails, title.innerText.replace(/\s+/g, " "), [poster]);
});

const movieTrigger = document.querySelector(".ai-movie-trigger");
const movieDialog = document.getElementById("movie-dialog");
const movieScreen = movieDialog.querySelector(".movie-screen");

movieTrigger.addEventListener("click", () => {
  const videoId = movieTrigger.dataset.youtubeId;
  const player = document.createElement("iframe");
  player.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&playsinline=1`;
  player.title = "다시, 색을 만나다 — YouTube 동영상";
  player.referrerPolicy = "strict-origin-when-cross-origin";
  player.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  player.allowFullscreen = true;
  movieTrigger.focus({ preventScroll: true });
  movieDialog.showModal();
  movieScreen.replaceChildren(player);
});

movieDialog.addEventListener("close", () => {
  if (movieDialog.open) return;
  movieScreen.replaceChildren();
  movieTrigger.focus({ preventScroll: true });
});

for (const dialog of document.querySelectorAll(".workshop-dialog")) {
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right ||
        event.clientY < top || event.clientY > bottom) {
      dialog.close();
    }
  });
}
