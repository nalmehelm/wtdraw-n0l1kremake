// "Base" of the sight: what is drawn under the sight on the canvas (grid / crosshair / nothing).
// This only affects the editor view, it is not exported.

const BASE_STORAGE_KEY = "wtdraw-base";

const baseModes = [ "standard", "custom", "crosshair", "none" ];

const STANDARD_GRID_STEP = 0.1;
const MIN_GRID_STEP = 0.01;
const MAX_GRID_STEP = 0.5;

const baseSettings =
    {
        mode: "standard",
        step: 0.05 // Grid step of the custom grid, in sight units (screen height = 1)
    };

try
{
    const saved = JSON.parse(localStorage.getItem(BASE_STORAGE_KEY));
    if (saved != null)
    {
        if (baseModes.includes(saved.mode)) baseSettings.mode = saved.mode;
        if (typeof saved.step === "number" && isFinite(saved.step)) baseSettings.step = clampGridStep(saved.step);
    }
}
catch (e)
{

}

function clampGridStep(step)
{
    return Math.min(MAX_GRID_STEP, Math.max(MIN_GRID_STEP, step));
}

function saveBaseSettings()
{
    try
    {
        localStorage.setItem(BASE_STORAGE_KEY, JSON.stringify(baseSettings));
    }
    catch (e)
    {

    }
}

// Used by canvas.js
function baseShowsGrid()
{
    return baseSettings.mode === "standard" || baseSettings.mode === "custom";
}

function baseShowsCrosshair()
{
    return baseSettings.mode !== "none";
}

function baseGridStep()
{
    return baseSettings.mode === "custom" ? baseSettings.step : STANDARD_GRID_STEP;
}

function setBaseMode(mode)
{
    if (!baseModes.includes(mode)) return;
    baseSettings.mode = mode;
    saveBaseSettings();
    refreshBaseMenu();
}

function setBaseStep(value)
{
    const step = parseFloat(value);
    if (!isNaN(step)) baseSettings.step = clampGridStep(step);
    saveBaseSettings();
    refreshBaseMenu();
}

function refreshBaseMenu()
{
    const select = el("baseSelect");
    const stepInput = el("baseStep");
    if (select == null || stepInput == null) return;

    select.value = baseSettings.mode;
    stepInput.value = baseSettings.step;
    stepInput.style.display = baseSettings.mode === "custom" ? "" : "none";
}

function updateBaseTitles()
{
    if (typeof lang === "undefined" || lang == null) return;

    const select = el("baseSelect");
    if (select == null) return;

    for (const option of select.options)
    {
        option.textContent = lang["base_" + option.value];
    }

    el("baseStep").title = lang.baseStepTitle;
}

function buildBaseMenu()
{
    const select = el("baseSelect");
    const stepInput = el("baseStep");
    if (select == null || stepInput == null) return;

    select.innerHTML = "";
    for (const mode of baseModes)
    {
        const option = document.createElement("option");
        option.value = mode;
        select.appendChild(option);
    }

    stepInput.min = MIN_GRID_STEP;
    stepInput.max = MAX_GRID_STEP;

    select.onchange = () => { setBaseMode(select.value); };
    stepInput.onchange = () => { setBaseStep(stepInput.value); };

    updateBaseTitles();
    refreshBaseMenu();
}

buildBaseMenu();
