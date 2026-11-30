// Sight base: everything in a War Thunder sight .blk except the drawn lines/quads.
// (central lines, range scale "crosshair_distances", distance correction, rangefinder settings, matchExpClass etc.)
// It is preserved on .blk import, editable here, and written in front of drawLines/drawQuads on export.

const SIGHT_BASE_STORAGE_KEY = "wtdraw-sight-base";

const sightBasePresets = [ "standard", "clean", "custom" ];

// Range scale: 200..6000 m, every second mark is labelled (label = hundreds of meters)
function buildDistancesBlock(enabled)
{
    let s = "crosshair_distances{\n";
    for (let i = 1; i <= 30; i++)
    {
        const meters = enabled ? i * 200 : 0;
        const label = (i % 2 === 0) ? i * 2 : 0;
        s += "  distance:p3=" + meters + ", " + label + ", 0\n";
    }
    s += "}";
    return s;
}

function buildSightBaseHeader(options)
{
    const yn = (v) => v ? "yes" : "no";

    return "crosshairHorVertSize:p2=3, 2\n" +
        "rangefinderProgressBarColor1:c=0, 255, 0, 64\n" +
        "rangefinderProgressBarColor2:c=255, 255, 255, 64\n" +
        "rangefinderTextScale:r=0.7\n" +
        "rangefinderUseThousandth:b=no\n" +
        "rangefinderVerticalOffset:r=0.1\n" +
        "rangefinderHorizontalOffset:r=5\n" +
        "detectAllyTextScale:r=0.7\n" +
        "detectAllyOffset:p2=4, 0.05\n" +
        "fontSizeMult:r=1\n" +
        "lineSizeMult:r=1\n" +
        "drawCentralLineVert:b=" + yn(options.vert) + "\n" +
        "drawCentralLineHorz:b=" + yn(options.horz) + "\n" +
        "drawSightMask:b=yes\n" +
        "useSmoothEdge:b=yes\n" +
        "crosshairColor:c=0, 0, 0, 0\n" +
        "crosshairLightColor:c=0, 0, 0, 0\n" +
        "crosshairDistHorSizeMain:p2=0.03, 0.02\n" +
        "crosshairDistHorSizeAdditional:p2=0.005, 0.003\n" +
        "distanceCorrectionPos:p2=-0.26, -0.05\n" +
        "drawDistanceCorrection:b=" + yn(options.correction) + "\n" +
        "\n" +
        buildDistancesBlock(options.distances) + "\n" +
        "\n" +
        "crosshair_hor_ranges{\n" +
        "}\n" +
        "\n" +
        "matchExpClass{\n" +
        "  exp_tank:b = yes\n" +
        "  exp_heavy_tank:b = yes\n" +
        "  exp_tank_destroyer:b = yes\n" +
        "  exp_SPAA:b = yes\n" +
        "}";
}

function sightBasePresetHeader(preset)
{
    switch (preset)
    {
        case "clean":
            // Like a "picture only" sight: no standard lines, range scale collapsed to the center
            return buildSightBaseHeader({ vert: false, horz: false, distances: false, correction: true });

        case "standard":
        default:
            return buildSightBaseHeader({ vert: true, horz: true, distances: true, correction: true });
    }
}

const sightBase =
    {
        preset: "standard",
        header: sightBasePresetHeader("standard")
    };

// ---------- BLK text helpers ----------

// Finds a top-level-or-nested block "name{ ... }" with balanced braces
function blkFindBlock(text, name)
{
    const re = new RegExp("(^|[\\s;}])" + name + "\\s*\\{", "g");
    const m = re.exec(text);
    if (m == null) return null;

    const start = m.index + m[1].length;
    let depth = 0;

    for (let i = text.indexOf("{", start); i < text.length; i++)
    {
        if (text[i] === "{") depth++;
        else if (text[i] === "}")
        {
            depth--;
            if (depth === 0) return { start: start, end: i + 1 };
        }
    }

    return { start: start, end: text.length }; // Unclosed block: up to the end
}

function blkRemoveBlock(text, name)
{
    let block;
    while ((block = blkFindBlock(text, name)) != null)
    {
        text = text.substring(0, block.start) + text.substring(block.end);
    }
    return text;
}

// The sight base of a .blk = the whole file without the drawn primitives
function extractSightBase(blkText)
{
    let header = blkRemoveBlock(blkRemoveBlock(blkText, "drawLines"), "drawQuads");
    return header.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function blkGetBool(text, name)
{
    const m = text.match(new RegExp("(?:^|[\\s;{])" + name + "\\s*:\\s*b\\s*=\\s*(\\w+)", "i"));
    if (m == null) return null;
    return /^(yes|true|1)$/i.test(m[1]);
}

function blkSetBool(text, name, value)
{
    const re = new RegExp("(^|[\\s;{])(" + name + "\\s*:\\s*b\\s*=\\s*)\\w+", "i");
    const v = value ? "yes" : "no";
    if (re.test(text)) return text.replace(re, "$1$2" + v);
    return name + ":b=" + v + "\n" + text;
}

function blkDistancesEnabled(text)
{
    const block = blkFindBlock(text, "crosshair_distances");
    if (block == null) return false;

    const body = text.substring(block.start, block.end);
    const re = /distance\s*:\s*p3\s*=\s*([-+\d.]+)/gi;
    let m;
    while ((m = re.exec(body)) !== null)
    {
        if (parseFloat(m[1]) > 0) return true;
    }
    return false;
}

function blkSetDistances(text, enabled)
{
    const block = blkFindBlock(text, "crosshair_distances");
    const newBlock = buildDistancesBlock(enabled);
    if (block == null) return text + "\n\n" + newBlock;
    return text.substring(0, block.start) + newBlock + text.substring(block.end);
}

// ---------- State ----------

function saveSightBaseToStorage()
{
    try
    {
        localStorage.setItem(SIGHT_BASE_STORAGE_KEY, JSON.stringify(sightBase));
    }
    catch (e)
    {

    }
}

function setSightBase(header, preset)
{
    sightBase.header = (header || "").trim();
    sightBase.preset = sightBasePresets.includes(preset) ? preset : "custom";
    saveSightBaseToStorage();
    refreshSightBaseMenu();
}

function setSightBasePreset(preset)
{
    if (preset === "custom") { refreshSightBaseMenu(); return; }
    setSightBase(sightBasePresetHeader(preset), preset);
}

// Data stored inside WTDraw .json saves
function sightBaseSaveData()
{
    return { preset: sightBase.preset, header: sightBase.header };
}

function applySightBaseSaveData(data)
{
    if (data == null || typeof data.header !== "string") return;
    setSightBase(data.header, data.preset);
}

// Used by canvas.js for the preview
function sightBaseCentralLines()
{
    return {
        vert: blkGetBool(sightBase.header, "drawCentralLineVert") === true,
        horz: blkGetBool(sightBase.header, "drawCentralLineHorz") === true
    };
}

// Full text in front of drawLines/drawQuads on export
function sightBaseExportHeader()
{
    return sightBase.header.length > 0 ? sightBase.header.replace(/\n/g, "\r\n") + "\r\n\r\n" : "";
}

// ---------- Menu ----------

const sightBaseToggles =
    [
        { id: "sbVert", get: (t) => blkGetBool(t, "drawCentralLineVert") === true, set: (t, v) => blkSetBool(t, "drawCentralLineVert", v) },
        { id: "sbHorz", get: (t) => blkGetBool(t, "drawCentralLineHorz") === true, set: (t, v) => blkSetBool(t, "drawCentralLineHorz", v) },
        { id: "sbDistances", get: (t) => blkDistancesEnabled(t), set: (t, v) => blkSetDistances(t, v) },
        { id: "sbCorrection", get: (t) => blkGetBool(t, "drawDistanceCorrection") === true, set: (t, v) => blkSetBool(t, "drawDistanceCorrection", v) }
    ];

function refreshSightBaseMenu()
{
    const select = el("sightBasePreset");
    if (select == null) return;

    select.value = sightBase.preset;

    for (const toggle of sightBaseToggles)
    {
        el(toggle.id).checked = toggle.get(sightBase.header);
    }
}

function updateSightBaseTitles()
{
    if (typeof lang === "undefined" || lang == null) return;

    const select = el("sightBasePreset");
    if (select == null) return;

    for (const option of select.options)
    {
        option.textContent = lang["sbPreset_" + option.value];
    }
}

function buildSightBaseMenu()
{
    const select = el("sightBasePreset");
    if (select == null) return;

    select.innerHTML = "";
    for (const preset of sightBasePresets)
    {
        const option = document.createElement("option");
        option.value = preset;
        select.appendChild(option);
    }
    select.onchange = () => { setSightBasePreset(select.value); };

    for (const toggle of sightBaseToggles)
    {
        el(toggle.id).onchange = () =>
        {
            setSightBase(toggle.set(sightBase.header, el(toggle.id).checked), "custom");
        };
    }

    updateSightBaseTitles();
    refreshSightBaseMenu();
}

// ---------- Raw editor ----------

function openSightBaseEditor()
{
    el("sightBaseText").value = sightBase.header;
    el("sightBaseEditor").style.display = "flex";
    el("sightBaseText").focus();
}

function closeSightBaseEditor()
{
    el("sightBaseEditor").style.display = "none";
}

function applySightBaseEditor()
{
    const text = el("sightBaseText").value;

    const opened = (text.match(/\{/g) || []).length;
    const closed = (text.match(/\}/g) || []).length;
    if (opened !== closed)
    {
        alert(lang.sbBracesError);
        return;
    }

    // Lines and quads are managed by the editor itself
    setSightBase(extractSightBase(text), "custom");
    closeSightBaseEditor();
}

// ---------- Init ----------

try
{
    const saved = JSON.parse(localStorage.getItem(SIGHT_BASE_STORAGE_KEY));
    if (saved != null && typeof saved.header === "string")
    {
        sightBase.header = saved.header;
        sightBase.preset = sightBasePresets.includes(saved.preset) ? saved.preset : "custom";
    }
}
catch (e)
{

}

buildSightBaseMenu();
