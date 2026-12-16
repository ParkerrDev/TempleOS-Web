# TempleOS-Web

Run TempleOS in your browser. Write HolyC, play games and save your work.

[Open TempleOS](https://templeosweb.netlify.app/) · [Guide](Doc/Guide.md) · [Watch in full resolution](Doc/Walkthrough.mp4)

<p align="center">
  <a href="https://templeosweb.netlify.app/">
    <img src="https://api.microlink.io?url=https://templeosweb.netlify.app/&amp;screenshot=true&amp;fullpage=true&amp;crop=center&amp;embed=screenshot.url" alt="TempleOS desktop" width="100%">
  </a>
</p>

<details>
<summary><b>Watch the 47-second walkthrough</b></summary>

[![Browsing files, running HolyC, saving a program to C: and opening Babel](Doc/Demo.webp)](Doc/Walkthrough.mp4)

</details>

<details>
<summary><b>Using the desktop</b></summary>

Click inside the desktop to use the mouse and keyboard. Press **Esc** to release the pointer. Use the **Keys** window to send Escape to a game.

- **Games** opens the catalog. Run a game in the browser or inside TempleOS, or edit its source.
- **HolyC Editor** lets you write, format and run HolyC.
- **Disk & Save** imports files, exports C: or saves the whole running machine.
- **Restart** returns to the stock desktop and preserves your saved C: drive.

C: changes save automatically in this browser's IndexedDB. Clearing site data removes them; export a disk image for a separate backup. Phones have touch controls and an on-screen key bar.

[Desktop guide](Doc/Guide.md#try-it) · [Games and authors](Demo/Games/README.md)

</details>

<details>
<summary><b>How it works</b></summary>

The desktop runs the real TempleOS V5.03 kernel and HolyC compiler. [HEMU](https://github.com/ParkerrDev/HEMU) resumes a prepared machine capture with the native desktop and Take Tour question already open.

HEMU's CPU and devices are written in HolyC and compiled to WebAssembly by [HolyC-wasm](https://github.com/ParkerrDev/HolyC-wasm). JavaScript connects the machine to browser workers, storage, sound and input. Games launched with **Run in Browser** compile directly to WASM; **Run in TempleOS** uses the emulated machine.

Resuming the capture skips the DVD’s BIOS loader. Compatibility and game checks have specific limits.

[Runtime and loading](Doc/Guide.md#how-it-works) · [Game compatibility](Demo/Games/Compatibility.json)

</details>

<details>
<summary><b>Build and contribute</b></summary>

In a fresh checkout with Node.js 22.19 or later, run

```sh
while read dir url sha; do git clone -q "$url" "$dir" && git -C "$dir" checkout -q "$sha"; done <Siblings.txt
while read dir url sha; do git clone -q "$url" "hemu/$dir" && git -C "hemu/$dir" checkout -q "$sha"; done <hemu/Siblings.txt
npm ci
npm run build
npm test
npm run serve
```

Open **http://localhost:8080**. The server sets the isolation headers needed by shared memory.

[Build, hosting and repository layout](Doc/Guide.md) · [Report a bug or suggest a game](https://github.com/ParkerrDev/TempleOS-Web/issues)

</details>

<details>
<summary><b>Self-host with Docker</b></summary>

On a Docker host, run these commands in a fresh checkout.

```sh
./gen-cert.sh              # self-signed certificate, ~100-year validity
docker compose up -d --build
```

Open `https://<server>:49311/`. Expect a browser warning for the self-signed certificate. The Dockerfile clones the pinned sibling repos and runs the build (tests skipped), and Caddy serves the result over HTTPS on port 49311; change that port in `docker-compose.yml` to avoid clashing with other sites.

</details>

<details>
<summary><b>Credits and related projects</b></summary>

TempleOS, HolyC, the sword-and-scales artwork and the 8×8 system font were created by **Terry A. Davis**. TempleOS is public domain. The project banner uses its font and artwork.

<p align="center">
  <img src="Doc/Brand.svg" alt="TempleOS-Web: TempleOS font, sword and scales" width="960">
</p>

[HEMU](https://github.com/ParkerrDev/HEMU) · [HolyC-wasm](https://github.com/ParkerrDev/HolyC-wasm) · [HolyC-fmt](https://github.com/ParkerrDev/HolyC-fmt) · [HolyCraft](https://github.com/ParkerrDev/HolyCraft) power the machine, compiler, formatter and voxel game.

[Archive transcriber](https://github.com/ParkerrDev/TerryADavis-archive-transcriber) · [Linux theme](https://github.com/ParkerrDev/omarchy-templeos)

[Full credits and third-party licenses](Doc/Guide.md#credits--licenses)

</details>
