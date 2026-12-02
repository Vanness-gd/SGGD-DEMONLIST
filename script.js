const STORAGE_KEY = "demons";
const demonList = document.getElementById("demonList");
const statusMessage = document.getElementById("statusMessage");
const publishForm = document.getElementById("publishForm");
const demonDialog = document.getElementById("demonDialog");
const detailThumbnail = document.getElementById("detailThumbnail");
const detailVideo = document.getElementById("detailVideo");
const watchVideo = document.getElementById("watchVideo");

function setStatus(message) {
    statusMessage.textContent = message;
}

function safeHttpUrl(value) {
    if (!value) {
        return "";
    }

    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:"
            ? url.href
            : "";
    } catch {
        return "";
    }
}

function youtubeVideoId(value) {
    const safeUrl = safeHttpUrl(value);
    if (!safeUrl) {
        return "";
    }

    const url = new URL(safeUrl);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    let videoId = "";

    if (host === "youtu.be") {
        videoId = url.pathname.split("/").filter(Boolean)[0] || "";
    } else if (
        host === "youtube.com" ||
        host === "m.youtube.com" ||
        host === "music.youtube.com"
    ) {
        if (url.pathname === "/watch") {
            videoId = url.searchParams.get("v") || "";
        } else {
            const parts = url.pathname.split("/").filter(Boolean);
            if (["shorts", "embed", "live"].includes(parts[0])) {
                videoId = parts[1] || "";
            }
        }
    }

    return /^[A-Za-z0-9_-]{11}$/.test(videoId) ? videoId : "";
}

function youtubeThumbnailUrl(video) {
    const videoId = youtubeVideoId(video);
    return videoId ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg` : "";
}

function loadDemons() {
    try {
        const savedDemons = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        if (!Array.isArray(savedDemons)) {
            throw new Error("Saved demon list is not an array.");
        }

        return savedDemons
            .filter((demon) => demon && typeof demon === "object")
            .map((demon) => {
                const video = safeHttpUrl(String(demon.video || ""));
                return {
                    name: String(demon.name || "Untitled demon"),
                    creator: String(demon.creator || "Unknown creator"),
                    verifier: String(demon.verifier || ""),
                    description: String(demon.description || ""),
                    thumbnail: youtubeThumbnailUrl(video) ||
                        safeHttpUrl(String(demon.thumbnail || "")),
                    video
                };
            });
    } catch {
        setStatus("The saved demon list could not be read. Publish a demon to create a new list.");
        return [];
    }
}

let demons = loadDemons();

function saveDemons() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(demons));
        return true;
    } catch {
        setStatus("Your browser could not save this list. Check its storage settings and try again.");
        return false;
    }
}

function createThumbnail(url, altText, className) {
    const frame = document.createElement("span");
    frame.className = className;

    const placeholder = document.createElement("span");
    placeholder.className = "thumbnail-placeholder";
    placeholder.textContent = "NO THUMBNAIL";
    frame.appendChild(placeholder);

    if (url) {
        const image = document.createElement("img");
        image.src = url;
        image.alt = altText;
        image.addEventListener("load", () => {
            placeholder.hidden = true;
        });
        image.addEventListener("error", () => {
            image.hidden = true;
        });
        frame.appendChild(image);
    }

    return frame;
}

function openDemonDetails(demon, index) {
    document.getElementById("detailRank").textContent = `RANK #${index + 1}`;
    document.getElementById("detailName").textContent = demon.name;
    document.getElementById("detailCreator").textContent = `Created by ${demon.creator}`;
    const verifier = document.getElementById("detailVerifier");
    verifier.textContent = demon.verifier ? `Verified by ${demon.verifier}` : "";
    verifier.hidden = !demon.verifier;
    document.getElementById("detailDescription").textContent = demon.description;
    document.getElementById("detailDescription").hidden = !demon.description;

    const thumbnailPlaceholder = detailVideo.querySelector(".thumbnail-placeholder");
    thumbnailPlaceholder.hidden = false;
    detailThumbnail.hidden = !demon.thumbnail;
    detailThumbnail.alt = `${demon.name} thumbnail`;
    detailThumbnail.onload = () => {
        thumbnailPlaceholder.hidden = true;
    };
    detailThumbnail.onerror = () => {
        detailThumbnail.hidden = true;
    };
    if (demon.thumbnail) {
        detailThumbnail.src = demon.thumbnail;
    } else {
        detailThumbnail.removeAttribute("src");
    }

    if (demon.video) {
        detailVideo.href = demon.video;
        detailVideo.hidden = false;
        watchVideo.href = demon.video;
        watchVideo.hidden = false;
    } else {
        detailVideo.removeAttribute("href");
        detailVideo.hidden = true;
        watchVideo.removeAttribute("href");
        watchVideo.hidden = true;
    }

    demonDialog.showModal();
}

function render() {
    demonList.replaceChildren();

    demons.forEach((demon, index) => {
        const entry = document.createElement("div");
        entry.className = "demon-entry";

        const card = document.createElement("button");
        card.type = "button";
        card.className = "demon-card";
        card.setAttribute("aria-label", `View details for rank ${index + 1}: ${demon.name}`);

        const rank = document.createElement("span");
        rank.className = "rank";
        rank.textContent = `#${String(index + 1).padStart(2, "0")}`;

        const thumbnail = createThumbnail(
            demon.thumbnail,
            `${demon.name} thumbnail`,
            "card-image-frame"
        );

        const info = document.createElement("span");
        info.className = "info";

        const name = document.createElement("span");
        name.className = "demon-name";
        name.textContent = demon.name;

        const creator = document.createElement("span");
        creator.className = "demon-creator";
        creator.textContent = `by ${demon.creator}`;

        info.append(name, creator);
        card.append(rank, thumbnail, info);
        card.addEventListener("click", () => openDemonDetails(demon, index));

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-button";
        removeButton.textContent = "Remove";
        removeButton.setAttribute("aria-label", `Remove ${demon.name} from the demon list`);
        removeButton.addEventListener("click", () => {
            if (!window.confirm(`Remove "${demon.name}" from the demon list?`)) {
                return;
            }

            const removedDemon = demons.splice(index, 1)[0];
            if (!saveDemons()) {
                demons.splice(index, 0, removedDemon);
                return;
            }

            render();
            setStatus(`${demon.name} was removed from the list.`);
        });

        entry.append(card, removeButton);
        demonList.appendChild(entry);
    });

    const count = demons.length;
    document.getElementById("demonCount").textContent =
        `${count} ${count === 1 ? "demon" : "demons"}`;
}

document.getElementById("closeDialog").addEventListener("click", () => {
    demonDialog.close();
});

demonDialog.addEventListener("click", (event) => {
    if (event.target === demonDialog) {
        demonDialog.close();
    }
});

publishForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const creator = document.getElementById("creator").value.trim();
    const verifier = document.getElementById("verifier").value.trim();
    const description = document.getElementById("description").value.trim();
    const videoInput = document.getElementById("video").value.trim();
    const rankInput = document.getElementById("rank").value.trim();

    if (!name || !creator) {
        setStatus("Please enter a demon name and creator.");
        return;
    }

    const video = safeHttpUrl(videoInput);

    if (videoInput && !video) {
        setStatus("The video link must start with http:// or https://.");
        return;
    }

    if (video && !youtubeVideoId(video)) {
        setStatus("Enter a valid YouTube video link so its thumbnail can be loaded.");
        return;
    }

    const thumbnail = youtubeThumbnailUrl(video);
    let rank = demons.length + 1;
    if (rankInput) {
        rank = Number(rankInput);
        if (!Number.isInteger(rank) || rank < 1) {
            setStatus("List position must be a whole number greater than zero.");
            return;
        }
        rank = Math.min(rank, demons.length + 1);
    }

    demons.splice(rank - 1, 0, {
        name,
        creator,
        verifier,
        description,
        thumbnail,
        video
    });

    if (!saveDemons()) {
        demons.splice(rank - 1, 1);
        return;
    }

    render();
    publishForm.reset();
    setStatus(`${name} published at rank #${rank}.`);
});

render();
