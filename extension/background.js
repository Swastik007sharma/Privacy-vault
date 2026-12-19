const BASE_URL = "https://local-vault.kitsaws.me";

chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => {
    console.error("Failed to configure side panel behavior:", err);
  });

const CONTEXT_MENU_ITEMS = [
  {
    id: "lv-open-home",
    title: "Open LocalVault",
    contexts: ["page", "action"],
  },
  {
    id: "lv-image-compress",
    title: "Compress / Edit Image in LocalVault",
    contexts: ["image"],
  },
  {
    id: "lv-image-exif",
    title: "Strip EXIF Data in LocalVault",
    contexts: ["image"],
  },
  {
    id: "lv-pdf-tools",
    title: "Open PDF Tools in LocalVault",
    contexts: ["link"],
    targetUrlPatterns: ["*://*/*.pdf", "*://*/*.pdf?*"],
  },
];

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    for (const item of CONTEXT_MENU_ITEMS) {
      chrome.contextMenus.create(item, () => {
        if (chrome.runtime.lastError) {
          console.error("Context menu error:", chrome.runtime.lastError.message);
        }
      });
    }
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  switch (info.menuItemId) {
    case "lv-open-home": {
      if (tab && typeof tab.windowId === "number" && chrome.sidePanel?.open) {
        chrome.sidePanel
          .open({ windowId: tab.windowId })
          .catch(() => chrome.tabs.create({ url: `${BASE_URL}/` }));
      } else {
        chrome.tabs.create({ url: `${BASE_URL}/` });
      }
      break;
    }
    case "lv-image-compress":
      chrome.tabs.create({ url: `${BASE_URL}/tools/compress-image` });
      break;
    case "lv-image-exif":
      chrome.tabs.create({ url: `${BASE_URL}/tools/remove-exif` });
      break;
    case "lv-pdf-tools":
      chrome.tabs.create({ url: `${BASE_URL}/tools/merge-pdf` });
      break;
    default:
      break;
  }
});
