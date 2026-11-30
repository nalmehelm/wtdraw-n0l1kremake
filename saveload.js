const saver = el("saver");

const SIGHT_BASE_SAVE_KEY = "__sightBase";

function formSaveData()
{
    const data = Object.fromEntries(objects);

    // The sight base (.blk header) is stored under a reserved key
    if (typeof sightBaseSaveData === "function") data[SIGHT_BASE_SAVE_KEY] = sightBaseSaveData();

    return JSON.stringify(data);
}

async function save()
{
    const file = new Blob([formSaveData()], {type: "application/json"});
    saver.href = URL.createObjectURL(file);

    const name = el("saveFileName").value.trim();
    saver.download = (name.length !== 0 ? name : "sight").replace(/\.json$/i, "") + ".json";
    saver.click();
}

el("loadButtonInput").onchange = () =>
{
    const input = el("loadButtonInput");
    const file = input.files[0];
    if (file == null) return;

    const fr = new FileReader();
    fr.onload = (e) =>
    {
        importFromText(e.target.result, file.name);
        input.value = ""; // Allow loading the same file again
    };
    fr.onerror = () =>
    {
        alert(lang.msgLoadFailed);
        input.value = "";
    };
    fr.readAsText(file);
};

// Loads a WTDraw .json save or a War Thunder sight .blk (text format)
function importFromText(text, fileName)
{
    text = stripBom(text);

    const isBlkName = typeof fileName === "string" && /\.blk$/i.test(fileName);
    const looksLikeJson = /^\s*\{\s*("|\})/.test(text);

    if (!isBlkName && looksLikeJson)
    {
        try
        {
            load(text);
        }
        catch (e)
        {
            alert(lang.msgLoadFailed);
        }

        return;
    }

    const parsed = parseBlk(text);

    if (parsed == null)
    {
        alert(lang.msgLoadFailed);
        return;
    }

    const header = extractSightBase(text);

    if (parsed.lines + parsed.quads === 0)
    {
        if (header.length === 0)
        {
            alert(lang.msgBlkEmpty);
            return;
        }

        // A sight without drawings: take only its base
        setSightBase(header, "custom");
        alert(lang.msgBlkBaseOnly);
        return;
    }

    objects = parsed.objects;
    refreshObjectsList();
    unselectAnyObjects();
    showInfo(null);
    clearEvents();

    if (header.length > 0) setSightBase(header, "custom");

    if (typeof fileName === "string" && fileName.length > 0)
    {
        el("saveFileName").value = fileName.replace(/\.[^.]*$/, "");
    }

    alert(lang.msgBlkLoaded.replace("{lines}", parsed.lines).replace("{quads}", parsed.quads));
}

function stripBom(text)
{
    return (typeof text === "string" && text.charCodeAt(0) === 0xFEFF) ? text.substring(1) : text;
}

function load(rawData)
{
    const data = JSON.parse(stripBom(rawData));

    if (data == null || typeof data !== "object" || Array.isArray(data))
    {
        throw new Error("Save data is not an object");
    }

    const base = data[SIGHT_BASE_SAVE_KEY];
    delete data[SIGHT_BASE_SAVE_KEY];
    if (base != null && typeof applySightBaseSaveData === "function") applySightBaseSaveData(base);

    objects = new Map(Object.entries(data));
    refreshObjectsList();
    unselectAnyObjects();
    clearEvents();
}

// ---------- BLK parsing ----------

// Extracts all numbers from a BLK value like "0.1, -0.2, 3e-2, 4"
function blkNumbers(value)
{
    const matches = value.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
    return matches == null ? [] : matches.map(parseFloat);
}

// Finds "name:type = value" inside a BLK block body and returns its numbers
function blkParam(body, name, type)
{
    const re = new RegExp("(?:^|[\\s;{])" + name + "\\s*:\\s*" + type + "\\s*=\\s*([^;\\r\\n}]*)", "i");
    const match = body.match(re);
    return match == null ? null : blkNumbers(match[1]);
}

function parseBlk(text)
{
    if (typeof text !== "string") return null;

    // Remove comments
    const clean = text
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/(^|[^:])\/\/.*$/gm, "$1");

    // A BLK sight must contain at least one block
    if (!/\{/.test(clean)) return null;

    const result = new Map();
    let id = 0;
    let lines = 0;
    let quads = 0;

    function point(arr, offset)
    {
        return { x: arr[offset], y: arr[offset + 1] };
    }

    // Lines: line { line:p4 = x1, y1, x2, y2; ... }
    const lineBlockRe = /\bline\s*\{([^{}]*)\}/g;
    let m;
    while ((m = lineBlockRe.exec(clean)) !== null)
    {
        const p4 = blkParam(m[1], "line", "p4");
        if (p4 == null || p4.length < 4 || p4.slice(0, 4).some(isNaN)) continue;

        const idStr = (id++).toString();
        result.set(idStr,
            {
                name: lang.line + idStr,
                type: "line",
                start: point(p4, 0),
                end: point(p4, 2),
                selected: false
            });
        lines++;
    }

    // Quads: quad { tl:p2 = x, y; tr:p2 = ...; br:p2 = ...; bl:p2 = ...; }
    const quadBlockRe = /\bquad\s*\{([^{}]*)\}/g;
    while ((m = quadBlockRe.exec(clean)) !== null)
    {
        const tl = blkParam(m[1], "tl", "p2");
        const tr = blkParam(m[1], "tr", "p2");
        const br = blkParam(m[1], "br", "p2");
        const bl = blkParam(m[1], "bl", "p2");

        const corners = [ tl, tr, br, bl ];
        if (corners.some((c) => c == null || c.length < 2 || isNaN(c[0]) || isNaN(c[1]))) continue;

        const idStr = (id++).toString();
        result.set(idStr,
            {
                name: lang.quad + idStr,
                type: "quad",
                pos1: point(tl, 0),
                pos2: point(tr, 0),
                pos3: point(br, 0),
                pos4: point(bl, 0),
                selected: false
            });
        quads++;
    }

    return { objects: result, lines: lines, quads: quads };
}

async function saveExport(data)
{
    const file = new Blob([data], {type: "text/plain"});
    saver.href = URL.createObjectURL(file);

    const name = el("saveFileName").value.trim();
    saver.download = (name.length !== 0 ? name : "sight").replace(/\.blk$/i, "") + ".blk";
    saver.click();
}
