# LocalVault Browser Extension (Manifest V3)

Quick-launch companion extension for **LocalVault** (`https://local-vault.kitsaws.me`), opening all 18 client-side PDF, Image, Video, and Security tools in Chrome or Microsoft Edge's persistent Side Panel or right-click context menu.

## Load Unpacked Locally (Chrome & Edge)

1. Open `chrome://extensions` in Google Chrome (or `edge://extensions` in Microsoft Edge).
2. Enable **Developer mode** (top-right toggle in Chrome; left sidebar in Edge).
3. Click **Load unpacked** and select the `extension/` directory in this repository.
4. Pin **LocalVault** from the extensions toolbar menu, then click the toolbar icon to open the Side Panel, or right-click any webpage, image, or `.pdf` link to use the context menu shortcuts.

## Chrome Web Store & Edge Add-ons Submission Checklist

- **Package:** Zip the contents of `extension/` (`manifest.json` at the archive root, without parent `extension/` wrapper folder).
- **Single-Purpose Description:** *"Provides instant Side Panel and right-click context menu shortcuts to LocalVault's client-side PDF, Image, Video, and Privacy tools."*
- **Minimal Permissions Justification:**
  - `sidePanel`: Displays the local `sidepanel.html` quick-launcher panel inside the browser sidebar.
  - `contextMenus`: Adds right-click shortcuts on pages, images, and `.pdf` links to open the corresponding LocalVault tool URL.
  - No host permissions (`<all_urls>`), tab reading, storage tracking, or remote scripts are requested.
- **Required Store Assets:**
  - Store screenshots (`1280×800` or `640×400`, PNG/JPEG) showing the Side Panel in light & dark mode plus context menu usage.
  - Small promotional tile (`440×280` PNG/JPEG).
  - Extension icons (`16×16`, `48×48`, `128×128` PNGs included in `extension/icons/`).
  - Privacy Policy URL (`https://local-vault.kitsaws.me/#privacy-guarantees`).
