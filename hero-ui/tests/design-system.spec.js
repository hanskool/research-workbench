import { test, expect } from "@playwright/test";

async function open(page, hash) {
  await page.goto("/?view=" + encodeURIComponent(hash) + "#" + hash, {
    waitUntil: "domcontentloaded",
  });
}

test("token values follow the actual theme; search works", async ({ page }) => {
  await open(page, "design-system");
  const skip=page.getByRole('link',{name:'Zum Inhalt springen'});
  await skip.focus();await page.keyboard.press('Enter');
  await expect(page.locator('#ds-content')).toBeFocused();
  await expect(page).toHaveURL(/#design-system$/);
  const white = page.getByRole("button", {
    name: "--ref-white kopieren",
    exact: true,
  });
  await expect(white).toContainText("#ffffff");
  await page
    .getByRole("button", { name: "Dunkle Ansicht", exact: true })
    .click();
  await expect(white).toContainText("#191919");
  await expect(white.locator(".ds-swatch")).toHaveCSS(
    "background-color",
    "rgb(25, 25, 25)",
  );
  await page
    .getByRole("textbox", { name: "Tokens durchsuchen" })
    .fill("--ref-control-md");
  await expect(page.locator(".ds-token")).toHaveCount(1);
  await expect(page.locator(".ds-token")).toContainText("36px");
});

test("all stories render without runtime errors or library writes", async ({
  page,
}) => {
  const errors = [],
    writes = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (r.method() === "POST") writes.push(r.url());
  });
  for (const id of [
    "buttons",
    "fields",
    "selection",
    "tags",
    "publication",
    "composer",
    "citation",
    "dialog",
  ]) {
    await open(page, "storybook/" + id);
    await expect(page.locator(".ds-story")).toBeVisible();
  }
  expect(errors).toEqual([]);
  expect(writes).toEqual([]);
});

test("select and segmented control support keyboard input", async ({
  page,
}) => {
  await open(page, "storybook/selection");
  const chapter = page.getByRole("combobox", { name: "Kapitel", exact: true });
  await chapter.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("option", { name: "Forschungsstand", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(
    page.getByRole("option", { name: "Studienmethodik", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(chapter).toContainText("Studienmethodik");
  // Wait for Radix's close autofocus before moving to the next control.
  await expect(chapter).toBeFocused();
  const group = page.getByRole("radiogroup", { name: "Ansicht wählen" });
  await group.getByRole("radio", { name: "Paper", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(group.getByRole("radio", {name:"Details",exact:true})).toBeFocused();
  await page.keyboard.press("Space");
  await expect(
    group.getByRole("radio", { name: "Details", exact: true }),
  ).toHaveAttribute("data-state", "on");
  const toggle = page.getByRole("switch", { name: "Bereits evaluiert" });
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(toggle).toBeChecked();
});

test("composer sends only on Enter, preserves Shift+Enter and resets", async ({
  page,
}) => {
  await open(page, "storybook/composer");
  const input = page.getByRole("textbox", { name: "Fundstellen suchen" });
  await input.fill("Eine Frage");
  await input.press("Shift+Enter");
  await input.type("mit Kontext");
  await expect(input).toHaveValue("Eine Frage\nmit Kontext");
  await input.press("Enter");
  await expect(input).toHaveValue("");
  await expect(page.getByRole("status")).toContainText(
    "Lokal abgesendet: Eine Frage",
  );
  await page.getByRole("switch", { name: "Ladezustand" }).click();
  await expect(input).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Nachricht senden" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Zurücksetzen", exact: true }).click();
  await expect(input).toBeEnabled();
});

test("citation review respects the verified-location gate", async ({
  page,
}) => {
  await open(page, "storybook/citation");
  const accept = page.getByRole("button", { name: "Übernehmen", exact: true });
  await page
    .getByRole("switch", { name: "Fundstelle im PDF gefunden" })
    .click();
  await expect(accept).toBeDisabled();
  await page
    .getByRole("switch", { name: "Fundstelle im PDF gefunden" })
    .click();
  await accept.click();
  await expect(page.locator(".ai-proposal")).toContainText(
    "Im Paper gespeichert",
  );
  await page.getByRole("button", { name: "Zurücksetzen", exact: true }).click();
  await page.getByRole("button", { name: "Verwerfen", exact: true }).click();
  await page
    .getByRole("button", { name: "Erneut prüfen", exact: true })
    .click();
  await expect(accept).toBeEnabled();
});

test("dialog closes with Escape and returns focus", async ({ page }) => {
  await open(page, "storybook/dialog");
  const trigger = page.getByRole("button", {
    name: "Paper hinzufügen",
    exact: true,
  });
  await trigger.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Titel" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Dialog schließen", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("publication updates keep row order and reader return preserves focus", async ({
  page,
}) => {
  await open(page, "literatur");
  await expect(page.locator(".local-banner")).toHaveCount(0);
  const first = page.locator(".paper").first(),
    title = await first.locator(".paper-title-link").innerText();
  await first
    .getByRole("button", { name: "1 von 5 für " + title, exact: true })
    .click();
  await expect(
    page.locator(".paper").first().locator(".paper-title-link"),
  ).toHaveText(title);
  await first.getByRole("switch").click();
  await expect(
    page.locator(".paper").first().locator(".paper-title-link"),
  ).toHaveText(title);
  await first.getByRole("switch").click();
  await first
    .getByRole("button", { name: "1 von 5 für " + title, exact: true })
    .click();
  await first.locator(".paper-title-link").click();
  await expect(page.locator(".reader-paper-title")).toHaveText(title);
  await page.getByRole("button", { name: "Zurück zur Bibliothek" }).click();
  await expect(page.locator(".paper-title-link").first()).toBeFocused();
});

test("normal controls use the documented dimensions and blue action color", async ({
  page,
}) => {
  await open(page, "storybook/buttons");
  const primary = page.getByRole("button", {
    name: "Änderungen speichern",
    exact: true,
  });
  await expect(primary).toHaveCSS("height", "36px");
  await expect(primary).toHaveCSS("background-color", "rgb(40, 104, 232)");
  await primary.focus();
  await expect(primary).toBeFocused();
  await expect(primary).toHaveCSS("outline-style", "solid");
});

test("light and dark layouts fit narrow and desktop viewports", async ({
  page,
}) => {
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const theme of ["light", "dark"]) {
      await open(page, "design-system");
      await page.evaluate(
        (t) => localStorage.setItem("masterarbeit-theme", JSON.stringify(t)),
        theme,
      );
      for (const hash of [
        "design-system",
        "storybook/publication",
        "storybook/composer",
        "storybook/citation",
        "literatur",
        "authors",
        "sources",
        "queries",
        "produkte",
        "archiv",
      ]) {
        await open(page, hash);
        await expect(page.locator("main")).toBeVisible();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `${hash}: ${width}px ${theme}`,
        ).toBe(true);
      }
    }
  }
});


test("shared add-paper dialog validates metadata and leaves AI enrichment pending without PDF", async ({ page }) => {
  await open(page, "literatur");
  await expect(page.locator(".local-banner")).toHaveCount(0);
  await page.getByRole("button", {name: "Paper hinzufügen", exact: true}).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", {name: "Paper speichern", exact: true}).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox", {name: "Titel"})).toBeFocused();
  await dialog.getByRole("textbox", {name: "Titel"}).fill("Isolated UI test publication");
  await dialog.getByRole("textbox", {name: "DOI", exact: true}).fill("invalid");
  await dialog.getByRole("button", {name: "Paper speichern", exact: true}).click();
  await expect(dialog.getByRole("alert")).toContainText("gültige DOI");
  await dialog.getByRole("textbox", {name: "DOI", exact: true}).fill("");
  await expect(dialog.getByText("Einordnung und Notizen", {exact:true})).toHaveCount(0);
  await expect(dialog.getByText("Datei-Upload", {exact:true})).toBeVisible();
  await dialog.getByRole("textbox",{name:"Autoren",exact:true}).fill("Synthetic Author");
  await dialog.getByRole("button", {name: "Paper speichern", exact: true}).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".paper").first()).toContainText("Isolated UI test publication");
  await expect(page.locator(".paper").first()).toContainText("Synthetic Author");
  await expect(page.locator(".paper").first()).toContainText("KI-Einordnung noch offen");
});


test("paper and details keep search entry and return to the previous view",async({page})=>{
 await page.route('**/api/ai/status',r=>r.fulfill({json:{configured:false}}));
 await open(page,'literatur');await page.locator('.paper-title-link').first().click();
 await expect(page.getByRole('tab')).toHaveText(['Paper','Details']);
 await expect(page.getByRole('combobox',{name:'Art der Anfrage'})).toHaveCount(0);
 await expect(page.locator('.chapter-select')).not.toContainText('Vorschlag');
 await expect(page.getByRole('textbox',{name:'Kurzüberblick'})).toHaveCount(0);
 for(const width of [390,768,1440]){
  await page.setViewportSize({width,height:900});
  for(const name of ['Paper','Details']){
   await page.getByRole('tab',{name,exact:true}).click();
   await expect(page.getByRole('tabpanel',{name,exact:true})).toBeVisible();
   await page.getByRole('textbox',{name:'Fundstellen suchen'}).fill('Does the paper support this claim?');
   await expect(page.getByRole('region',{name:'Gefundene Textstellen'})).toBeVisible();
   await page.getByRole('button',{name:'Fundstellensuche schließen'}).click();
   await expect(page.getByRole('tabpanel',{name,exact:true})).toBeVisible();
   await expect(page.getByRole('textbox',{name:'Fundstellen suchen'})).toHaveValue('');
   expect(await page.locator('.reader-fullscreen').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  }
 }
 await page.getByRole('button',{name:'KI-Einstellungen'}).click();
 const dialog=page.getByRole('dialog',{name:'KI für Fundstellen verbinden'});
 await expect(dialog.getByLabel('OpenAI-API-Schlüssel')).toBeFocused();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('button',{name:'KI-Einstellungen'})).toBeFocused();
});

test('selected sidebar surfaces remain stable on hover in both themes and tags are capped', async ({page})=>{
 await open(page,'literatur');
 const allCounts=await page.locator('.paper .tags').evaluateAll(nodes=>nodes.map(el=>el.querySelectorAll(':scope > .category-chip').length));
 expect(Math.max(...allCounts)).toBeLessThanOrEqual(5);
 const selected=page.getByRole('navigation',{name:'Bibliotheksbereiche'}).getByRole('button',{name:'Literatur',exact:true});
 for(const dark of [false,true]){
  if(dark)await page.getByRole('switch',{name:'Dunkle Ansicht',exact:true}).click();
  await page.getByRole('heading',{name:/Publikationen/}).hover();
  const before=await selected.boundingBox();
  const background=await selected.evaluate(el=>getComputedStyle(el).backgroundColor);
  await selected.hover();
  await expect(selected).toHaveCSS('background-color',background);
  expect(await selected.boundingBox()).toEqual(before);
  await expect(selected).toHaveCSS('border-top-width','0px');
 }
});
