const BASE_URL = "https://local-vault.kitsaws.me";

const CATEGORIES = [
  { id: "pdf", label: "PDF Tools", badge: "PDF" },
  { id: "image", label: "Image Tools", badge: "IMG" },
  { id: "video", label: "Video Tools", badge: "VID" },
  { id: "privacy", label: "Privacy & Security", badge: "SEC" },
];

const TOOLS = [
  {
    slug: "merge-pdf",
    name: "Merge PDF",
    category: "pdf",
    summary: "Combine PDFs or drag & reorder individual pages",
    keywords: "pdf merge combine pages reorder interleave",
  },
  {
    slug: "split-pdf",
    name: "Split PDF",
    category: "pdf",
    summary: "Extract page ranges or burst every page",
    keywords: "pdf split extract pages zip",
  },
  {
    slug: "pdf-to-image",
    name: "PDF to Image",
    category: "pdf",
    summary: "Render PDF pages to PNG or JPG locally",
    keywords: "pdf png jpg image export render",
  },
  {
    slug: "image-to-pdf",
    name: "Image to PDF",
    category: "pdf",
    summary: "Combine JPG, PNG, and WebP into one PDF",
    keywords: "jpg png webp to pdf document",
  },
  {
    slug: "organize-pdf",
    name: "Organize PDF",
    category: "pdf",
    summary: "Reorder, rotate, duplicate, or delete PDF pages",
    keywords: "pdf organize rearrange rotate delete duplicate",
  },
  {
    slug: "compress-image",
    name: "Compress Image",
    category: "image",
    summary: "Batch compress JPG, PNG, and WebP with savings",
    keywords: "image compress shrink optimize jpg png webp",
  },
  {
    slug: "resize-image",
    name: "Resize Image",
    category: "image",
    summary: "Scale by pixel dimensions or percentage",
    keywords: "image resize scale width height percent",
  },
  {
    slug: "crop-image",
    name: "Crop Image",
    category: "image",
    summary: "Crop, rotate, and flip with aspect ratios",
    keywords: "image crop rotate flip 16:9 1:1",
  },
  {
    slug: "convert-image",
    name: "Convert Image",
    category: "image",
    summary: "Convert between PNG, JPG, and WebP",
    keywords: "image convert png jpg webp format",
  },
  {
    slug: "trim-video",
    name: "Trim Video",
    category: "video",
    summary: "Cut start and end timestamps quickly",
    keywords: "video trim cut clip mp4 mov webm",
  },
  {
    slug: "video-to-audio",
    name: "Video to Audio",
    category: "video",
    summary: "Extract MP3 or WAV audio from video",
    keywords: "video audio mp3 wav extract",
  },
  {
    slug: "mute-video",
    name: "Mute Video",
    category: "video",
    summary: "Remove audio track losslessly",
    keywords: "video mute remove audio silent",
  },
  {
    slug: "video-to-gif",
    name: "Video to GIF",
    category: "video",
    summary: "Convert short clips to animated GIFs",
    keywords: "video gif animated palette",
  },
  {
    slug: "compress-video",
    name: "Compress Video",
    category: "video",
    summary: "Shrink MP4, MOV, WebM, MKV, AVI via FFmpeg",
    keywords: "video compress shrink mp4 720p 1080p",
  },
  {
    slug: "convert-video",
    name: "Convert Video",
    category: "video",
    summary: "Transcode between MP4, WebM, MOV, and MKV",
    keywords: "video convert transcode mp4 webm mov mkv",
  },
  {
    slug: "remove-exif",
    name: "Remove EXIF Data",
    category: "privacy",
    summary: "Inspect and scrub GPS & camera metadata",
    keywords: "privacy exif gps metadata scrub photo",
  },
  {
    slug: "redact-pdf",
    name: "Redact PDF",
    category: "privacy",
    summary: "Black out & flatten sensitive PDF text",
    keywords: "privacy pdf redact blackout flatten",
  },
  {
    slug: "encrypt-file",
    name: "Encrypt & Decrypt File",
    category: "privacy",
    summary: "Lock any file with Web Crypto AES-256-GCM",
    keywords: "privacy encrypt decrypt aes-256 vault password",
  },
];

function openUrl(url) {
  if (typeof chrome !== "undefined" && chrome.tabs?.create) {
    chrome.tabs.create({ url });
  } else {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

function renderTools(query) {
  const container = document.getElementById("tool-groups");
  const emptyState = document.getElementById("empty-state");
  const emptyMessage = document.getElementById("empty-message");
  const normalized = query.trim().toLowerCase();

  container.replaceChildren();

  let totalMatched = 0;

  for (const cat of CATEGORIES) {
    const matched = TOOLS.filter((tool) => {
      if (tool.category !== cat.id) return false;
      if (!normalized) return true;
      const haystack =
        `${tool.name} ${tool.summary} ${tool.keywords} ${cat.label}`.toLowerCase();
      return haystack.includes(normalized);
    });

    if (matched.length === 0) continue;
    totalMatched += matched.length;

    const section = document.createElement("section");
    section.className = "category-section";

    const header = document.createElement("div");
    header.className = "category-header";

    const heading = document.createElement("h2");
    heading.className = "category-title";
    heading.textContent = cat.label;

    const count = document.createElement("span");
    count.className = "category-count";
    count.textContent = String(matched.length);

    header.append(heading, count);
    section.appendChild(header);

    const list = document.createElement("div");
    list.className = "tool-list";

    for (const tool of matched) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tool-btn";
      btn.addEventListener("click", () => {
        openUrl(`${BASE_URL}/tools/${tool.slug}`);
      });

      const left = document.createElement("span");
      left.className = "tool-left";

      const pill = document.createElement("span");
      pill.className = `tool-pill ${tool.category}`;
      pill.textContent = cat.badge;
      pill.setAttribute("aria-hidden", "true");

      const meta = document.createElement("span");
      meta.className = "tool-meta";

      const name = document.createElement("span");
      name.className = "tool-name";
      name.textContent = tool.name;

      const desc = document.createElement("span");
      desc.className = "tool-desc";
      desc.textContent = tool.summary;

      meta.append(name, desc);
      left.append(pill, meta);

      const arrow = document.createElement("span");
      arrow.className = "tool-arrow";
      arrow.textContent = "→";
      arrow.setAttribute("aria-hidden", "true");

      btn.append(left, arrow);
      list.appendChild(btn);
    }

    section.appendChild(list);
    container.appendChild(section);
  }

  if (totalMatched === 0) {
    emptyMessage.textContent = `No tools matched "${query.trim()}".`;
    emptyState.hidden = false;
  } else {
    emptyState.hidden = true;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("tool-search");
  const clearBtn = document.getElementById("clear-search");
  const resetBtn = document.getElementById("reset-search");

  const syncSearch = () => {
    clearBtn.hidden = searchInput.value.length === 0;
    renderTools(searchInput.value);
  };

  searchInput.addEventListener("input", syncSearch);

  clearBtn.addEventListener("click", () => {
    searchInput.value = "";
    syncSearch();
    searchInput.focus();
  });

  resetBtn.addEventListener("click", () => {
    searchInput.value = "";
    syncSearch();
    searchInput.focus();
  });

  for (const link of document.querySelectorAll('a[data-external-link="true"]')) {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      openUrl(link.href);
    });
  }

  renderTools("");
});
