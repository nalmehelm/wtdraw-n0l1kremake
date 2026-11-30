// Theme handling. Loaded in <head> so the theme is applied before the page renders (no white flash).

const THEME_STORAGE_KEY = "wtdraw-theme";

const themePalettes =
    {
        // RGB triplets (without alpha) used by the canvas renderer
        dark:
            {
                fg: "235, 235, 235",
                selected: "90, 170, 255",
                ghost: "80, 220, 120"
            },
        light:
            {
                fg: "0, 0, 0",
                selected: "0, 0, 255",
                ghost: "0, 128, 0"
            }
    };

let currentTheme = "dark"; // Dark theme is the default

try
{
    if (localStorage.getItem(THEME_STORAGE_KEY) === "light") currentTheme = "light";
}
catch (e)
{

}

document.documentElement.setAttribute("data-theme", currentTheme);

function themeColors()
{
    return themePalettes[currentTheme];
}

function setTheme(theme)
{
    currentTheme = (theme === "light") ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", currentTheme);

    try
    {
        localStorage.setItem(THEME_STORAGE_KEY, currentTheme);
    }
    catch (e)
    {

    }

    updateThemeButton();
}

function toggleTheme()
{
    setTheme(currentTheme === "dark" ? "light" : "dark");
}

function updateThemeButton()
{
    const button = document.getElementById("themeButton");
    if (button == null) return;

    // Show the icon of the theme the button switches TO
    button.innerHTML = currentTheme === "dark" ? "&#9728;" : "&#9790;";

    if (typeof lang !== "undefined" && lang != null)
    {
        button.title = currentTheme === "dark" ? lang.themeToLight : lang.themeToDark;
    }
}
