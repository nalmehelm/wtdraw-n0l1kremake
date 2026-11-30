// Reticle color, same presets as the in-game "Reticle color" option of War Thunder.
// This is a preview setting only: the color is not part of the exported .blk (it is chosen in the game settings).

const RETICLE_COLOR_STORAGE_KEY = "wtdraw-reticle-color";

const reticleColors =
    [
        { id: "auto", rgb: null }, // Follows the theme: light lines on dark, dark lines on light
        { id: "white", rgb: "255, 255, 255" },
        { id: "lightGreen", rgb: "0, 255, 60" },
        { id: "green", rgb: "20, 255, 0" },
        { id: "lime", rgb: "130, 255, 0" },
        { id: "yellow", rgb: "255, 255, 0" },
        { id: "orange", rgb: "255, 136, 0" },
        { id: "red", rgb: "255, 36, 0" },
        { id: "cyan", rgb: "0, 200, 255" },
        { id: "blue", rgb: "0, 100, 255" },
        { id: "black", rgb: "0, 0, 0" }
    ];

let reticleColorId = "auto";

try
{
    const saved = localStorage.getItem(RETICLE_COLOR_STORAGE_KEY);
    if (saved != null && reticleColors.some((c) => c.id === saved)) reticleColorId = saved;
}
catch (e)
{

}

function reticleColorEntry()
{
    return reticleColors.find((c) => c.id === reticleColorId) || reticleColors[0];
}

// RGB triplet of the drawn objects
function reticleRgb()
{
    const entry = reticleColorEntry();
    return entry.rgb != null ? entry.rgb : themeColors().fg;
}

// RGB triplet of the selection highlight, kept distinguishable from the reticle color
function selectionRgb()
{
    return (reticleColorId === "blue" || reticleColorId === "cyan") ? "255, 0, 255" : themeColors().selected;
}

function setReticleColor(id)
{
    if (!reticleColors.some((c) => c.id === id)) return;
    reticleColorId = id;

    try
    {
        localStorage.setItem(RETICLE_COLOR_STORAGE_KEY, id);
    }
    catch (e)
    {

    }

    markReticleColor();
}

function buildReticleColorPicker()
{
    const container = el("reticleColors");
    if (container == null) return;

    container.innerHTML = "";

    for (const color of reticleColors)
    {
        const swatch = document.createElement("button");
        swatch.className = "colorSwatch" + (color.rgb == null ? " colorSwatchAuto" : "");
        swatch.id = "reticleColor_" + color.id;
        if (color.rgb != null) swatch.style.backgroundColor = "rgb(" + color.rgb + ")";
        swatch.onclick = () => { setReticleColor(color.id); };

        container.appendChild(swatch);
    }

    markReticleColor();
    updateReticleColorTitles();
}

function markReticleColor()
{
    for (const color of reticleColors)
    {
        const swatch = el("reticleColor_" + color.id);
        if (swatch != null) swatch.classList.toggle("selected", color.id === reticleColorId);
    }
}

function updateReticleColorTitles()
{
    if (typeof lang === "undefined" || lang == null) return;

    for (const color of reticleColors)
    {
        const swatch = el("reticleColor_" + color.id);
        if (swatch != null) swatch.title = lang["color_" + color.id];
    }
}

buildReticleColorPicker();
