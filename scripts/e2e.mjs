// End-to-end browser checks for the portfolio: every interactive control on
// desktop and mobile. Runs against a live server (BASE_URL, default local :3100).
// Usage: node scripts/e2e.mjs

import puppeteer from "puppeteer-core";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const CHROME =
  process.env.CHROME_PATH ??
  "/home/oussa/.omp/puppeteer/chrome/linux-150.0.7871.24/chrome-linux64/chrome";
const DOWNLOADS = "/tmp/portfolio-e2e-downloads";

const results = [];
let pageErrors = [];
let consoleErrors = [];

function check(name, ok, detail = "") {
  results.push({ name, ok: Boolean(ok), detail });
  if (!ok) console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ""}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function newPage(browser, viewport) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  pageErrors = [];
  consoleErrors = [];
  page.on("pageerror", (e) => pageErrors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(m.text());
  });
  return page;
}

async function clearStorage(page) {
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

async function dismissWelcome(page) {
  const btn = await page.$('button[aria-label="Dismiss welcome"]');
  if (btn) {
    await btn.click();
    await sleep(250);
  }
}

async function clickText(page, selector, text) {
  const handles = await page.$$(selector);
  for (const h of handles) {
    const t = await h.evaluate((el) => (el.textContent ?? "").trim());
    if (t.includes(text)) {
      await h.click();
      return true;
    }
  }
  return false;
}

async function desktopSuite(browser) {
  console.log("Desktop 1440x900");
  fs.rmSync(DOWNLOADS, { recursive: true, force: true });
  fs.mkdirSync(DOWNLOADS, { recursive: true });
  const page = await newPage(browser, { width: 1440, height: 900 });
  const cdp = await page.createCDPSession();
  await cdp.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: DOWNLOADS });
  await cdp.send("Browser.grantPermissions", {
    origin: BASE,
    permissions: ["clipboardReadWrite", "clipboardSanitizedWrite"],
  });

  await clearStorage(page);
  await page.reload({ waitUntil: "networkidle0" });

  // --- 3D opening: shown on first visit, does not lock scroll, auto-opens ---
  const introShown = await page.waitForSelector(".intro-root", { timeout: 4000 }).catch(() => null);
  check("opening: 3D intro visible on first visit", Boolean(introShown));
  if (introShown) {
    const introInfo = await page.evaluate(() => {
      const el = document.querySelector(".intro-root");
      const r = el?.getBoundingClientRect();
      return {
        covers: r ? r.width >= window.innerWidth - 20 && r.height >= window.innerHeight - 2 : false,
        hasButton: Boolean(document.querySelector(".intro-root button")),
        overflow: getComputedStyle(document.body).overflow,
        canvasOrCube: Boolean(document.querySelector(".intro-root canvas, .intro-cube")),
        progress: Boolean(document.querySelector(".intro-progress")),
      };
    });
    check("opening: intro covers viewport with 3D asset + enter button", introInfo.covers && introInfo.hasButton && introInfo.canvasOrCube && introInfo.progress, JSON.stringify(introInfo));
    check("opening: intro never locks body scroll", introInfo.overflow !== "hidden", introInfo.overflow);
    // drag the asset: must not dismiss
    await page.mouse.move(720, 450);
    await page.mouse.down();
    await page.mouse.move(860, 500, { steps: 6 });
    await page.mouse.up();
    await sleep(300);
    check("opening: dragging the 3D asset does not dismiss intro", Boolean(await page.$(".intro-root")));
    // auto-opens within AUTO_ENTER_MS
    await page.waitForFunction(() => !document.querySelector(".intro-root"), { timeout: 9000 });
    check("opening: intro auto-opens without clicking", true);
    await sleep(300);
  }
  const afterIntro = await page.evaluate(() => ({
    h1: Boolean(document.querySelector("h1")),
    overflow: getComputedStyle(document.body).overflow,
    scrollable: document.documentElement.scrollHeight > window.innerHeight + 400,
  }));
  check("opening: hero visible after intro", afterIntro.h1 && afterIntro.scrollable);
  check("opening: body is never scroll-locked", afterIntro.overflow !== "hidden", afterIntro.overflow);
  await page.evaluate(() => window.scrollTo(0, 600));
  await sleep(150);
  check("opening: page scrolls after intro", (await page.evaluate(() => window.scrollY)) > 400);
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(150);

  // --- Welcome popup ---
  const welcome = await page.waitForSelector('[aria-label="Welcome from Virtual Oussama"]', { timeout: 6000 }).catch(() => null);
  check("welcome: avatar popup appears automatically", Boolean(welcome));
  if (welcome) {
    const info = await page.evaluate(() => {
      const d = document.querySelector('[aria-label="Welcome from Virtual Oussama"]');
      const img = d?.querySelector("img");
      const r = d?.getBoundingClientRect();
      return {
        hasImg: Boolean(img),
        imgOk: img ? img.complete && img.naturalWidth > 0 : false,
        withinViewport: r ? r.left >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight : false,
      };
    });
    check("welcome: avatar image rendered", info.hasImg && info.imgOk);
    check("welcome: fits viewport", info.withinViewport);
    const size = await page.evaluate(() => {
      const r = document.querySelector('[aria-label="Welcome from Virtual Oussama"]').getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    });
    check("welcome: compact popup (max 280x190 desktop)", size.w <= 280 && size.h <= 190, JSON.stringify(size));
    // "See his work" link present
    const workLink = await page.$eval(
      '[aria-label="Welcome from Virtual Oussama"]',
      (d) => d.querySelector('a[href="/#work"]')?.textContent?.trim() ?? "",
    );
    check("welcome: has work link", /Work|See his work/.test(workLink), workLink);
    const wa = await page.$eval(
      '[aria-label="Welcome from Virtual Oussama"]',
      (d) => d.querySelector('a[href*="wa.me"]')?.getAttribute("href") ?? "",
    );
    check("welcome: has WhatsApp link", wa.startsWith("https://wa.me/"));
    await dismissWelcome(page);
    check("welcome: dismiss closes it", !(await page.$('[aria-label="Welcome from Virtual Oussama"]')));
  }
  // Reload in same session: intro is skipped and welcome stays dismissed.
  await page.reload({ waitUntil: "networkidle0" });
  await sleep(400);
  check("opening: intro not shown again in same session", !(await page.$(".intro-root")));
  await sleep(1600);
  check("welcome: not shown again in same session", !(await page.$('[aria-label="Welcome from Virtual Oussama"]')));

  // --- Navbar ---
  const nav = await page.$eval(".nav-shell", (el) => {
    const s = getComputedStyle(el);
    return {
      backdrop: s.backdropFilter || s.webkitBackdropFilter,
      h: el.getBoundingClientRect().height,
    };
  });
  check("nav: glassmorphism backdrop-filter", /blur\(/.test(nav.backdrop), nav.backdrop);
  check("nav: visible height 56-64px", nav.h >= 54 && nav.h <= 64, `${nav.h}px`);
  const navLayout = await page.evaluate(() => {
    const nav = document.querySelector("nav[aria-label=Main]");
    const items = [...nav.querySelectorAll("a, button")].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    const tops = items.map((e) => Math.round(e.getBoundingClientRect().top));
    const r = nav.getBoundingClientRect();
    const allInside = items.every((e) => {
      const b = e.getBoundingClientRect();
      return b.left >= r.left - 1 && b.right <= r.right + 1;
    });
    const maxH = Math.max(...items.map((e) => e.getBoundingClientRect().height));
    return { spread: Math.max(...tops) - Math.min(...tops), allInside, maxH: Math.round(maxH) };
  });
  check("nav: items stay on one row (no wrapped links)", navLayout.spread <= 6, JSON.stringify(navLayout));
  check("nav: items stay inside the bar", navLayout.allInside, JSON.stringify(navLayout));

  for (const id of ["work", "atlas", "experience", "skills", "quest", "contact"]) {
    const clicked = await page.evaluate((id) => {
      const el = document.querySelector(`ul a[href="/#${id}"]`);
      if (!el) return false;
      el.click();
      return true;
    }, id);
    check(`nav: link #${id} exists + clicks`, clicked);
  }
  await page.waitForFunction(() => window.scrollY > 1000, { timeout: 4000 }).catch(() => {});
  check(
    "nav: link scrolled to contact",
    await page.evaluate(() => window.scrollY > 1000),
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(400);

  // command palette button in nav
  await page.click('button[aria-label="Open terminal command palette"]');
  await page.waitForSelector('[role="dialog"][aria-label="Portfolio terminal"]', { timeout: 3000 });
  check("nav: command palette button opens terminal", true);
  await page.keyboard.press("Escape");
  await sleep(250);
  check("terminal: Escape closes", !(await page.$('[role="dialog"][aria-label="Portfolio terminal"]')));

  // theme toggle
  const themeBefore = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  await page.click('button[aria-label="Switch to light palette"]');
  const themeAfter = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  check("nav: theme toggle switches palette", themeBefore === "mocha" && themeAfter === "latte");
  await page.click('button[aria-label="Switch to dark palette"]');
  check(
    "nav: theme toggle switches back",
    (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === "mocha",
  );

  // CV links
  const cvLinks = await page.$$eval('a[href="/cv.pdf"]', (as) => as.length);
  check("nav+hero+contact: CV links present", cvLinks >= 3, `${cvLinks} links`);

  // --- Hero ---
  const heroBtns = await page.$$eval("#home a.btn, #home button", (els) =>
    els.map((e) => ({ text: (e.textContent ?? "").replace(/\s+/g, " ").trim(), href: e.getAttribute("href") })),
  );
  check("hero: start a project -> #contact", heroBtns.some((b) => /Start a project/.test(b.text) && b.href === "#contact"));
  check("hero: Start interviewing with Oussama CTA", heroBtns.some((b) => /Start interviewing with Oussama/.test(b.text)));
  check("hero: GitHub + LinkedIn links", heroBtns.filter((b) => /GitHub|LinkedIn/.test(b.text)).length === 2);
  check("hero: Copy email button present", Boolean(await page.$('button[aria-label="Copy email address"]')));

  // copy email
  await page.click('button[aria-label="Copy email address"]');
  await sleep(300);
  check("hero: copy email shows copied state", Boolean(await page.$('button[aria-label="Email copied"]')));
  const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ""));
  check("hero: clipboard has email", clip === "oussamabbelgacem@gmail.com", clip);

  // hero terminal opens
  await page.click('button[title="Open the interactive terminal"]');
  await page.waitForSelector('[role="dialog"][aria-label="Portfolio terminal"]', { timeout: 3000 });
  check("hero: terminal box opens terminal", true);
  await page.click('button[aria-label="Close terminal"]');
  await sleep(200);
  check("terminal: close button works", !(await page.$('[role="dialog"][aria-label="Portfolio terminal"]')));

  // --- Work ---
  const filters = await page.$$eval('#work [role="tab"]', (els) => els.map((e) => e.textContent.trim()));
  check("work: 6 category filter tabs", filters.length === 6, filters.join(", "));
  await clickText(page, '#work [role="tab"]', "Mobile");
  await sleep(300);
  const cardsMobile = await page.$$eval("#work article", (els) => els.length);
  check("work: Mobile filter narrows cards", cardsMobile >= 1 && cardsMobile < 7, `${cardsMobile} cards`);
  await clickText(page, '#work [role="tab"]', "All");
  await sleep(300);
  const cardsAll = await page.$$eval("#work article", (els) => els.length);
  check("work: All shows every project", cardsAll >= 8, `${cardsAll} cards`);
  const caseLinks = await page.$$eval('#work a[href^="/work/"]', (els) => els.length);
  check("work: cards link to case studies", caseLinks >= 8, `${caseLinks} links`);

  // quest step 1 opens case study modal
  await page.evaluate(() => document.getElementById("quest")?.scrollIntoView({ behavior: "instant", block: "center" }));
  await sleep(400);
  await clickText(page, "#quest button", "Open SmartDocs AI");
  await page.waitForSelector('[role="dialog"][aria-label*="case study"]', { timeout: 3000 });
  check("quest: Open SmartDocs AI opens case study modal", true);
  await page.click('button[aria-label="Close case study"]');
  await sleep(250);
  check("work modal: close button works", !(await page.$('[role="dialog"][aria-label*="case study"]')));
  const afterModal = await page.evaluate(() => ({
    bodyOverflow: getComputedStyle(document.body).overflow,
    htmlOverflow: getComputedStyle(document.documentElement).overflow,
  }));
  check("scroll lock: released after closing case study modal", afterModal.bodyOverflow !== "hidden" && afterModal.htmlOverflow !== "hidden", JSON.stringify(afterModal));
  const yBefore = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => window.scrollBy(0, 500));
  await sleep(200);
  check("scroll lock: page scrolls after closing case study modal", (await page.evaluate(() => window.scrollY)) > yBefore);

  // --- Interview with Virtual Oussama (3D avatar, lip-sync, pointer look, consent) ---
  await page.evaluate(() => document.getElementById("atlas")?.scrollIntoView({ behavior: "instant", block: "center" }));
  await sleep(250);
  await clickText(page, "#atlas button", "Start interviewing with Oussama");
  await page.waitForSelector('[data-interview="open"]', { timeout: 4000 });
  await page.waitForFunction(() => document.querySelector('[data-interview="open"] [data-avatar="ready"]'), { timeout: 15000 });
  await sleep(500);
  const interviewStage = await page.$('[data-interview="open"] .interview-stage');
  const ivBase = await page.evaluate(() => {
    const d = document.querySelector('[data-interview="open"]');
    const host = d.querySelector('[data-avatar="ready"]');
    const canvas = host?.querySelector("canvas");
    const stage = d.querySelector(".interview-stage")?.getBoundingClientRect();
    const card = d.querySelector(".card")?.getBoundingClientRect();
    return {
      canvas: Boolean(canvas),
      cw: canvas ? Math.round(canvas.getBoundingClientRect().width) : 0,
      stageVisible: Boolean(stage && stage.top >= 0 && stage.bottom <= innerHeight),
      modalFits: Boolean(card && card.top >= 0 && card.bottom <= innerHeight),
      hasConsent: Boolean(d.querySelector('input[type="checkbox"]')),
      hasBars: (d.querySelectorAll(".interview-bar").length ?? 0) >= 18,
      hasLangButtons: ["EN", "FR", "AR"].every((l) => Array.from(d.querySelectorAll("button")).some((b) => b.textContent.trim() === l)),
    };
  });
  check("interview: opens from Atlas CTA with 3D avatar canvas rendered", ivBase.canvas && ivBase.cw >= 200, JSON.stringify(ivBase));
  check("interview: avatar stage + consent + waveform + EN/FR/AR inside viewport", ivBase.stageVisible && ivBase.modalFits && ivBase.hasConsent && ivBase.hasBars && ivBase.hasLangButtons, JSON.stringify(ivBase));
  const hireCta = await page.evaluate(() => {
    const d = document.querySelector('[data-interview="open"]');
    const cta = d.querySelector('[data-hire-cta="true"]');
    const wa = cta?.querySelector('a[href^="https://wa.me/"]');
    const cv = cta?.querySelector('a[href="/cv.pdf"]');
    return { present: Boolean(cta), wa: Boolean(wa && /WhatsApp/.test(wa.textContent)), cv: Boolean(cv) };
  });
  check("interview: recruiter CTA (WhatsApp + CV) visible under avatar", hireCta.present && hireCta.wa && hireCta.cv, JSON.stringify(hireCta));
  // tap the avatar -> acknowledgement reaction
  const stageBox = await interviewStage.boundingBox();
  await page.mouse.click(stageBox.x + stageBox.width / 2, stageBox.y + stageBox.height / 2);
  await sleep(200);
  const reactCount = await page.evaluate(() => Number(document.querySelector('[data-interview="open"] [data-avatar="ready"]')?.dataset.react || 0));
  check("interview: tapping the 3D avatar triggers a reaction", reactCount >= 1, `react=${reactCount}`);
  // pointer look: move across the viewport, avatar head angle must follow
  await page.mouse.move(30, 450);
  await sleep(450);
  const lookL = await page.evaluate(() => Number(document.querySelector('[data-interview="open"] [data-avatar="ready"]')?.dataset.look || 0));
  await page.mouse.move(1410, 450);
  await sleep(450);
  const lookR = await page.evaluate(() => Number(document.querySelector('[data-interview="open"] [data-avatar="ready"]')?.dataset.look || 0));
  check("interview: 3D avatar turns toward the interviewer's cursor", Math.abs(lookR - lookL) > 0.04, `${lookL.toFixed(2)} -> ${lookR.toFixed(2)}`);
  // ask a starter: answer + lip-sync mouth amplitude while speaking
  await page.evaluate(() => {
    const d = document.querySelector('[data-interview="open"]');
    Array.from(d.querySelectorAll("button")).find((b) => b.textContent.includes("Tell me about yourself"))?.click();
  });
  let peakMouth = 0;
  let sawSpeaking = false;
  for (let i = 0; i < 14; i++) {
    await sleep(160);
    const st = await page.evaluate(() => {
      const d = document.querySelector('[data-interview="open"]');
      const host = d.querySelector('[data-avatar="ready"]');
      return {
        mouth: Number(host?.dataset.mouth || 0),
        speaking: Boolean(d.querySelector(".interview-stage.is-speaking")),
        text: d.innerText,
      };
    });
    peakMouth = Math.max(peakMouth, st.mouth);
    if (st.speaking) sawSpeaking = true;
  }
  check("interview: starter question answered with grounded text + sources", await page.evaluate(() => {
    const d = document.querySelector('[data-interview="open"]');
    return /Oussama|ESPIRIT|ESPRIT|SmartDocs|engineer|ingénieur/i.test(d.innerText) && d.querySelectorAll('a[href^="/work/"], a[href="/#"]').length > 0;
  }));
  check("interview: 3D avatar lip-syncs while speaking", sawSpeaking && peakMouth > 0.12, `speaking=${sawSpeaking} peakMouth=${peakMouth}`);
  // language switch resets transcript and greeting
  await page.evaluate(() => {
    const d = document.querySelector('[data-interview="open"]');
    Array.from(d.querySelectorAll("button")).find((b) => b.textContent.trim() === "FR")?.click();
  });
  await sleep(250);
  check("interview: FR switch shows French greeting", await page.$eval('[data-interview="open"]', (el) => /Bienvenue dans l'entretien/.test(el.innerText)));
  await page.evaluate(() => {
    const d = document.querySelector('[data-interview="open"]');
    Array.from(d.querySelectorAll("button")).find((b) => b.textContent.trim() === "EN")?.click();
  });
  await sleep(150);
  await page.keyboard.press("Escape");
  await sleep(250);
  check("interview: Escape closes dialog", !(await page.$('[data-interview="open"]')));
  check("interview: closing releases scroll lock", await page.evaluate(() => getComputedStyle(document.body).overflow !== "hidden"));

  // --- Atlas section ---
  await page.evaluate(() => document.getElementById("atlas")?.scrollIntoView({ behavior: "instant", block: "center" }));
  await sleep(300);
  await page.click("#atlas-input");
  await page.type("#atlas-input", "What is AutoHub's architecture?");
  await page.click('#atlas button[aria-label="Send question"]');
  await sleep(800);
  const atlasReply = await page.evaluate(() => {
    const sec = document.getElementById("atlas");
    const text = sec?.innerText ?? "";
    return {
      answered: /AutoHub|Garage|Eureka/i.test(text),
      listen: Boolean(sec?.querySelector('button[title="Read this answer aloud"], button[title="Stop reading this answer"]')),
      sources: sec?.querySelectorAll('a[href^="/work/"], a[href^="/#"]').length ?? 0,
    };
  });
  check("atlas: answer rendered", atlasReply.answered);
  check("atlas: sources/citations rendered", atlasReply.sources > 0, `${atlasReply.sources}`);
  check("atlas: Listen button rendered", atlasReply.listen);

  // suggested question button
  const suggestedClicked = await clickText(page, "#atlas button", "Which projects show RAG");
  check("atlas: suggested question button works", suggestedClicked);
  await sleep(700);

  // --- Role match ---
  const roleOptions = await page.$$eval("#role-select option", (els) => els.map((e) => e.value));
  check("role match: includes agent engineer track", roleOptions.includes("agent"), roleOptions.join(","));
  await page.select("#role-select", "backend");
  const chipClicked = await clickText(page, '#fit button[aria-pressed]', "Spring");
  check("role match: skill chip toggles", chipClicked);
  await page.type("#jd", "Looking for Spring Boot, Kafka, PostgreSQL microservices engineer");
  await clickText(page, '#fit button', "Run match");
  await sleep(400);
  const fitScore = await page.$eval("#fit", (el) => {
    const m = el.innerText.match(/\b(\d{2,3})\b\s*\n?.*(Strong|Good|Partial) match/s);
    return m ? Number(m[1]) : null;
  });
  check("role match: score appears", fitScore !== null && fitScore >= 40 && fitScore <= 100, `${fitScore}`);
  await page.select("#role-select", "agent");
  const agentChips = await page.$$eval('#fit button[aria-pressed]', (els) => els.map((e) => e.textContent.trim()));
  check("role match: agent track has MCP + evals + guardrails chips", ["MCP", "Evals", "Guardrails"].every((c) => agentChips.includes(c)), agentChips.join(","));
  for (const label of agentChips) await clickText(page, '#fit button[aria-pressed]', label);
  await page.click('#fit button.btn-primary');
  await sleep(300);
  const agentFit = await page.$eval("#fit", (el) => el.innerText);
  check("role match: agent engineer track scores high with all chips", /Agent Engineer/.test(agentFit) && /\b(9[0-8])\b/.test(agentFit), agentFit.slice(0, 120));

  // --- Skills bars ---
  const bars = await page.$$eval("#skills li [role='img'] > span", (els) =>
    els.map((e) => ({
      w: e.getBoundingClientRect().width,
      bg: getComputedStyle(e).backgroundColor,
    })),
  );
  check("skills: all bars have visible fill", bars.length >= 25 && bars.every((b) => b.w > 2 && b.bg !== "rgba(0, 0, 0, 0)"), `${bars.length} bars`);
  const devopsBar = await page.$$eval("#skills li", (lis) => {
    const li = lis.find((l) => /Docker|GitHub Actions/.test(l.textContent ?? ""));
    const fill = li?.querySelector("[role='img'] > span");
    return fill ? getComputedStyle(fill).backgroundColor : "";
  });
  check("skills: DevOps & QA bar coloured", /rgb\(/.test(devopsBar), devopsBar);

  // --- Quest quiz ---
  const qText = await page.$eval("#quest", (el) => el.innerText);
  check("quest: shows Step 1/3 -> complete", /Step \d of 3|Challenge complete/.test(qText));
  // answer all 3 quiz questions correctly using the answers from data (index 1, 2, 0)
  const correctIdx = [1, 2, 0];
  for (let i = 0; i < 3; i++) {
    const qb = await page.$$("#quest .rounded-xl button.flex.items-center.gap-2");
    // quiz option buttons: inside the card with "Question N of 3"
    const clicked = await page.evaluate((idx) => {
      const blocks = [...document.querySelectorAll("#quest div")].filter((d) =>
        /Question \d of 3/.test(d.textContent ?? "") && d.querySelectorAll("button").length >= 3,
      );
      const block = blocks.sort((a, b) => a.textContent.length - b.textContent.length)[0];
      if (!block) return false;
      const opts = [...block.querySelectorAll("button")].filter((b) => /^[A-D]/.test(b.textContent.trim()) || b.textContent.trim().length > 5);
      // option buttons start with A/B/C/D letter bubble, so pick by position among direct grid children
      const grid = block.querySelector(".grid");
      const buttons = grid ? [...grid.querySelectorAll("button")] : opts;
      buttons[idx]?.click();
      return Boolean(buttons[idx]);
    }, correctIdx[i]);
    check(`quest quiz Q${i + 1}: answer button works`, clicked);
    await sleep(250);
    if (i < 2) {
      const nextOk = await clickText(page, "#quest button", "Next question");
      check(`quest quiz Q${i + 1}: Next button works`, nextOk);
      await sleep(250);
    }
  }
  const quizDone = await page.$eval("#quest", (el) => el.innerText);
  check("quest quiz: final 'That is all three' shown", /That is all three/.test(quizDone));

  // quest restart
  const restartOk = await clickText(page, "#quest button", "restart");
  check("quest: restart button works", restartOk);
  await sleep(300);

  // --- Hiring brief ---
  await clickText(page, "#brief button", "Save brief card");
  await sleep(1400);
  const pngFiles = fs.readdirSync(DOWNLOADS).filter((f) => f.endsWith(".png"));
  check("brief: Save brief card downloads PNG", pngFiles.length >= 1, pngFiles.join(","));
  await clickText(page, "#brief button", "Copy text brief");
  await sleep(300);
  const briefCopied = await page.$eval("#brief", (el) => /Copied to clipboard/.test(el.innerText));
  check("brief: Copy text brief changes to Copied", briefCopied);
  const briefClip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ""));
  check("brief: clipboard contains brief", briefClip.includes("Oussama Ben Belgacem"), briefClip.slice(0, 60));
  const shareClicked = await clickText(page, "#brief button", "Share portfolio");
  check("brief: Share portfolio button present + clickable", shareClicked);
  await sleep(200);

  // --- Contact ---
  const contactLinks = await page.$$eval("#contact a[href]", (as) =>
    as.map((a) => ({ href: a.getAttribute("href"), text: (a.textContent ?? "").replace(/\s+/g, " ").trim() })),
  );
  check("contact: WhatsApp button", contactLinks.some((l) => l.href?.startsWith("https://wa.me/") && /WhatsApp Oussama/.test(l.text)));
  check("contact: Email button", contactLinks.some((l) => l.href?.startsWith("mailto:")));
  check("contact: LinkedIn button", contactLinks.some((l) => l.href?.includes("linkedin.com")));
  check("contact: tel link", contactLinks.some((l) => l.href?.startsWith("tel:")));
  check("contact: GitHub link", contactLinks.some((l) => l.href?.includes("github.com")));
  await page.evaluate(() => document.getElementById("contact")?.scrollIntoView({ behavior: "instant", block: "center" }));
  await sleep(200);
  // contact copy-email button
  const copyEmailBtn = await page.evaluateHandle(() => {
    const sec = document.getElementById("contact");
    return [...sec.querySelectorAll("button")].find((b) => /gmail\.com|Email copied/.test(b.textContent ?? "")) ?? null;
  });
  if (copyEmailBtn.asElement()) {
    await copyEmailBtn.asElement().click();
    await sleep(250);
    check("contact: copy email button works", await page.$eval("#contact", (el) => /Email copied/.test(el.innerText)));
  } else check("contact: copy email button found", false);

  // FAQ details toggle
  const faqOpen = await page.evaluate(() => {
    const d = document.querySelector("#faq details");
    if (!d) return false;
    d.querySelector("summary")?.click();
    return d.open === true;
  });
  check("faq: details open on summary click", faqOpen);

  // --- Terminal commands ---
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.keyboard.down("Control");
  await page.keyboard.press("k");
  await page.keyboard.up("Control");
  await page.waitForSelector("#terminal-input", { timeout: 2000 });
  check("terminal: Ctrl+K opens", true);
  await page.type("#terminal-input", "help");
  await page.keyboard.press("Enter");
  await sleep(200);
  await page.type("#terminal-input", "projects");
  await page.keyboard.press("Enter");
  await sleep(200);
  const termText = await page.$eval('[aria-label="Portfolio terminal"]', (el) => el.innerText);
  check("terminal: help + projects output", /whoami|projects|ask/i.test(termText) && /smartdocs-ai|autohub/i.test(termText));
  await page.type("#terminal-input", "exit");
  await page.keyboard.press("Enter");
  await sleep(250);
  check("terminal: exit command closes", !(await page.$('[aria-label="Portfolio terminal"]')));

  // --- Floating chat ---
  const launcher = await page.$('button[aria-label="Ask Virtual Oussama"]');
  check("chat: launcher present", Boolean(launcher));
  await launcher.click();
  await page.waitForSelector("#floating-chat", { timeout: 3000 });
  check("chat: opens panel", true);
  const chatHeader = await page.$eval("#floating-chat", (el) => ({
    avatar: Boolean(el.querySelector('img[src*="avatar"]')),
    title: /Virtual Oussama/.test(el.innerText),
    wa: Boolean(el.querySelector('a[href*="wa.me"]')),
  }));
  check("chat: avatar + Virtual Oussama header", chatHeader.avatar && chatHeader.title);
  check("chat: WhatsApp send button", chatHeader.wa);
  await page.type("#floating-chat-input", "Is Oussama available for freelance?");
  await page.click('#floating-chat button[aria-label="Send question"]');
  await sleep(900);
  const chatAfter = await page.$eval("#floating-chat", (el) => ({
    answered: /freelance|available|WhatsApp/i.test(el.innerText),
    fallback: el.querySelector('a[href*="wa.me"]')?.getAttribute("href")?.includes("New%20chat") ?? false,
  }));
  check("chat: grounded answer", chatAfter.answered);
  check("chat: WhatsApp transcript fallback appears", chatAfter.fallback);
  const chatFollow = await page.$eval("#floating-chat", (el) => {
    const buttons = [...el.querySelectorAll("button")].map((b) => (b.textContent ?? "").trim());
    return buttons.some((t) => /Quelle stack|What stack did he use|Is Oussama available|Qu'a-t-il livré|What else has he shipped|What services does he offer|Show me his strongest projects|Tell me about Oussama in 30 seconds/i.test(t));
  });
  check("chat: contextual follow-up chips after an answer", chatFollow);
  await page.type("#floating-chat-input", "merci beaucoup");
  await page.click('#floating-chat button[aria-label="Send question"]');
  await sleep(700);
  const chatThanks = await page.$eval("#floating-chat", (el) => ({
    thanks: /Avec plaisir|You're welcome|De nada/i.test(el.innerText),
    noDump: !/wa\.me\/21655435015/.test(el.innerText.split("merci beaucoup").pop() ?? ""),
  }));
  check("chat: thanks handled conversationally without contact dump", chatThanks.thanks && chatThanks.noDump, JSON.stringify(chatThanks));
  await page.keyboard.press("Escape");
  await sleep(200);
  check("chat: Escape closes", !(await page.$("#floating-chat")));
  const beforeScroll = await page.evaluate(() => window.scrollY);
  await page.evaluate(() => window.scrollBy(0, 400));
  await sleep(200);
  check("scroll lock: page still scrolls after chat", (await page.evaluate(() => window.scrollY)) !== beforeScroll);

  // --- Footer ---
  const footerLinks = await page.$$eval("footer a[href]", (as) => as.map((a) => a.getAttribute("href")));
  check("footer: link set", ["mailto:", "wa.me", "github.com", "linkedin.com", "/cv.pdf", "#brief"].every((frag) => footerLinks.some((h) => h?.includes(frag))), footerLinks.join(","));

  // --- All buttons named + links valid ---
  const audit = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll("button")];
    const unnamed = buttons.filter((b) => {
      const r = b.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      const name = (b.getAttribute("aria-label") || b.textContent || b.title || "").trim();
      return !name;
    }).length;
    const anchors = [...document.querySelectorAll("a[href]")];
    const badHrefs = anchors
      .map((a) => a.getAttribute("href"))
      .filter((h) => h && h !== "#" && !/^(#|\/|https?:|mailto:|tel:)/.test(h));
    return { visibleButtons: buttons.filter((b) => b.getBoundingClientRect().width > 0).length, unnamed, badHrefs };
  });
  check("a11y: every visible button has an accessible name", audit.unnamed === 0, `${audit.unnamed}/${audit.visibleButtons} unnamed`);
  check("links: all hrefs are valid schemes", audit.badHrefs.length === 0, audit.badHrefs.join(","));

  // Every same-page anchor target exists
  const brokenAnchors = await page.evaluate(() => {
    const ids = new Set([...document.querySelectorAll("[id]")].map((e) => e.id));
    return [...document.querySelectorAll('a[href^="/#"]')]
      .map((a) => a.getAttribute("href").slice(2))
      .filter((id) => !ids.has(id));
  });
  check("links: all /#anchors resolve to an element", brokenAnchors.length === 0, [...new Set(brokenAnchors)].join(","));

  // --- Case study page ---
  await page.goto(`${BASE}/work/autohub`, { waitUntil: "networkidle0" });
  check("case page: H1 is AutoHub", /AutoHub/.test(await page.$eval("h1", (e) => e.textContent)));
  check("case page: Chat launcher present", Boolean(await page.$('button[aria-label="Ask Virtual Oussama"]')));
  check("case page: Nav present", Boolean(await page.$(".nav-shell")));
  await page.goto(`${BASE}/work/smartdocs-ai`, { waitUntil: "networkidle0" });
  // next link
  await clickText(page, "main a.card", "Next");
  await page.waitForFunction(() => location.pathname !== "/work/smartdocs-ai", { timeout: 4000 });
  check("case page: Next card navigates", (await page.evaluate(() => location.pathname)).startsWith("/work/"));
  await page.goto(`${BASE}/work/autohub`, { waitUntil: "networkidle0" });
  await clickText(page, "main a.btn", "All projects");
  await page.waitForFunction(() => location.pathname === "/", { timeout: 4000 });
  check("case page: All projects returns home", true);

  // --- "Follow one request" journey (journey-story section + Tether + scene) ---
  await page.waitForSelector('[data-scene="1"] article', { timeout: 6000 });
  await page.evaluate(() => document.querySelector('[data-scene="1"]')?.scrollIntoView({ behavior: "instant", block: "center" }));
  await page.waitForFunction(() => {
    const r = document.querySelector('[data-scene="1"] article')?.getBoundingClientRect();
    return Boolean(r && r.top >= 0 && r.bottom <= window.innerHeight);
  }, { timeout: 4000 }).catch(() => {});
  await sleep(400);
  const storyLayout = await page.evaluate(() => {
    const steps = [...document.querySelectorAll(".journey-step")];
    const visibleCards = steps.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    }).length;
    const main = document.querySelector("main").getBoundingClientRect();
    const scene = document.querySelector(".eh-scene")?.getBoundingClientRect();
    const canvas = document.querySelector(".eh-scene canvas");
    const vw = document.documentElement.clientWidth;
    // A fixed full-window canvas stops at the scrollbar (innerWidth minus ~15px).
    return {
      n: steps.length,
      visibleCards,
      sceneFull: scene ? scene.width >= window.innerWidth - 20 && scene.height >= window.innerHeight - 2 : false,
      mainFrac: main.width / vw,
      canvas: Boolean(canvas),
      tether: Boolean(document.querySelector(".tether")),
    };
  });
  check("journey: 6 steps + contact scene marker", storyLayout.n === 6, JSON.stringify(storyLayout));
  check("journey: full-window scene, content column ~58% on desktop", storyLayout.sceneFull && storyLayout.mainFrac > 0.5 && storyLayout.mainFrac < 0.65 && storyLayout.visibleCards >= 1, JSON.stringify(storyLayout));
  check("journey: scene canvas + tether mounted", storyLayout.canvas && storyLayout.tether);
  const sceneP1 = await page.evaluate(() => document.querySelector(".eh-scene [data-eh-p]")?.dataset.ehP);
  check("journey: scene progress publishes data-eh-p", Number(sceneP1) >= 0.9, String(sceneP1));
  const tether = await page.evaluate(() => {
    const path = document.querySelector(".tether path");
    const live = document.querySelector("[data-journey][data-live]");
    return { d: path?.getAttribute("d") ?? "", op: path?.style.opacity, live: Boolean(live), focus: document.querySelector("[data-eh-focus]")?.dataset.ehFocus ?? "" };
  });
  check("journey: tether links the active block to the object", tether.live && tether.d.startsWith("M") && tether.op === "1" && /^\d+,\d+$/.test(tether.focus), JSON.stringify(tether).slice(0, 200));
  // approve the agent action
  await page.evaluate(() => document.querySelector('[data-scene="4"]')?.scrollIntoView({ behavior: "instant", block: "center" }));
  await sleep(600);
  const approveBtn = await page.$('[data-scene="4"] button');
  check("journey: approve button present at the guardrail step", Boolean(approveBtn));
  if (approveBtn) {
    await approveBtn.click();
    await sleep(500);
    const approved = await page.evaluate(() => {
      const b = document.querySelector('[data-scene="4"] button');
      return { text: b?.textContent?.trim() ?? "", flag: b?.getAttribute("data-approved") ?? "" };
    });
    check("journey: approve button flips to approved state", /Approved/.test(approved.text) && approved.flag === "1", JSON.stringify(approved));
  }
  // final step: typed request fills WhatsApp + email links
  await page.evaluate(() => document.querySelector('[data-scene="6"]')?.scrollIntoView({ behavior: "instant", block: "center" }));
  await sleep(500);
  const textarea = await page.$("#journey-request");
  check("journey: request textarea present", Boolean(textarea));
  if (textarea) {
    await textarea.type("Need a Next.js + .NET portal for my casting startup");
    await sleep(200);
    const links = await page.evaluate(() => {
      const step = document.querySelector('[data-scene="6"]');
      return {
        wa: step.querySelector('a[href*="wa.me"]')?.getAttribute("href") ?? "",
        mail: step.querySelector('a[href^="mailto:"]')?.getAttribute("href") ?? "",
      };
    });
    check("journey: WhatsApp link carries the typed request", links.wa.includes("Need%20a%20Next.js"), links.wa.slice(0, 90));
    check("journey: email link carries the typed request", links.mail.includes("Need%20a%20Next.js") && links.mail.includes("oussamabbelgacem@gmail.com"), links.mail.slice(0, 110));
  }
  await page.evaluate(() => document.querySelector("#contact")?.scrollIntoView({ behavior: "instant", block: "center" }));
  await sleep(600);
  const sceneP6 = await page.evaluate(() => document.querySelector(".eh-scene [data-eh-p]")?.dataset.ehP);
  check("journey: scene reaches the contact scene (6)", Number(sceneP6) >= 5.5, String(sceneP6));

  // Mobile viewport nav on home? handled in mobile suite below.
  check("desktop: no page errors", pageErrors.length === 0, pageErrors.join(" | ").slice(0, 300));
  check("desktop: no console errors", consoleErrors.length === 0, consoleErrors.join(" | ").slice(0, 300));
  await page.close();
}

async function mobileSuite(browser) {
  console.log("Mobile 390x844");
  const page = await newPage(browser, { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await clearStorage(page);
  await page.reload({ waitUntil: "networkidle0" });

  // Mobile: CSS-3D intro curtain auto-opens, never locks scroll
  const mIntro = await page.waitForSelector(".intro-root", { timeout: 4000 }).catch(() => null);
  check("mobile opening: 3D intro visible on first visit", Boolean(mIntro));
  if (mIntro) {
    const mInfo = await page.evaluate(() => ({
      overflow: getComputedStyle(document.body).overflow,
      hasButton: Boolean(document.querySelector(".intro-root button")),
      hasAsset: Boolean(document.querySelector(".intro-root canvas, .intro-cube")),
    }));
    check("mobile opening: intro has tap-to-enter button + 3D asset", mInfo.hasButton && mInfo.hasAsset, JSON.stringify(mInfo));
    check("mobile opening: body is not scroll-locked", mInfo.overflow !== "hidden", mInfo.overflow);
    await page.waitForFunction(() => !document.querySelector(".intro-root"), { timeout: 9000 });
    check("mobile opening: intro auto-opens without tapping", true);
    await sleep(300);
  }
  const mOpen = await page.evaluate(() => ({
    overflow: getComputedStyle(document.body).overflow,
    h1: Boolean(document.querySelector("h1")),
    scrollable: document.documentElement.scrollHeight > window.innerHeight + 400,
  }));
  check("mobile opening: hero visible and scrollable", mOpen.h1 && mOpen.scrollable);
  check("mobile opening: body never scroll-locked", mOpen.overflow !== "hidden", mOpen.overflow);
  await page.evaluate(() => window.scrollTo(0, 500));
  await sleep(150);
  check("mobile opening: page scrolls after intro", (await page.evaluate(() => window.scrollY)) > 300);
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(150);

  // Welcome popup
  const welcome = await page.waitForSelector('[aria-label="Welcome from Virtual Oussama"]', { timeout: 6000 }).catch(() => null);
  check("mobile welcome: popup appears", Boolean(welcome));
  if (welcome) {
    const fit = await page.evaluate(() => {
      const r = document.querySelector('[aria-label="Welcome from Virtual Oussama"]').getBoundingClientRect();
      return { left: r.left, right: r.right, bottom: r.bottom, vw: window.innerWidth, vh: window.innerHeight };
    });
    check("mobile welcome: fits viewport", fit.left >= 0 && fit.right <= fit.vw && fit.bottom <= fit.vh, JSON.stringify(fit));
    const msize = await page.evaluate(() => {
      const r = document.querySelector('[aria-label="Welcome from Virtual Oussama"]').getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), vw: window.innerWidth };
    });
    check("mobile welcome: compact popup (<= 280px wide, <= 180px tall)", msize.w <= 280 && msize.h <= 180, JSON.stringify(msize));
    // tap "Ask me" -> opens chat
    await clickText(page, '[aria-label="Welcome from Virtual Oussama"] button', "Ask me");
    await page.waitForSelector("#floating-chat", { timeout: 3000 });
    check("mobile welcome: Ask me anything opens chat", true);
    const chatFit = await page.evaluate(() => {
      const r = document.getElementById("floating-chat").getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, vw: window.innerWidth, vh: window.innerHeight };
    });
    check("mobile chat: panel within viewport", chatFit.left >= 0 && chatFit.right <= chatFit.vw && chatFit.top >= 0 && chatFit.bottom <= chatFit.vh, JSON.stringify(chatFit));
    await page.type("#floating-chat-input", "What is CastiRo7ek?");
    await page.click('#floating-chat button[aria-label="Send question"]');
    await sleep(900);
    check("mobile chat: answers", await page.$eval("#floating-chat", (el) => /CastiRo7ek|casting/i.test(el.innerText)));
    await page.click('#floating-chat button[aria-label="Close chat"]');
    await sleep(200);
    check("mobile chat: close button works", !(await page.$("#floating-chat")));
  }

  // Mobile menu
  const menuBtn = await page.$('button[aria-label="Open menu"]');
  check("mobile nav: menu button visible", Boolean(menuBtn));
  await menuBtn.click();
  await page.waitForSelector("#mobile-nav", { timeout: 2000 });
  check("mobile nav: menu opens", true);
  const menuInfo = await page.evaluate(() => {
    const m = document.getElementById("mobile-nav");
    const r = m.getBoundingClientRect();
    return { links: m.querySelectorAll("a").length, fits: r.left >= 0 && r.right <= window.innerWidth, vw: window.innerWidth };
  });
  check("mobile nav: menu has links + fits viewport", menuInfo.links >= 8 && menuInfo.fits, JSON.stringify(menuInfo));
  await clickText(page, "#mobile-nav a", "Skills");
  await sleep(500);
  check("mobile nav: link closes menu", !(await page.$("#mobile-nav")));
  check("mobile nav: scrolled to skills", await page.evaluate(() => window.scrollY > 500));

  // Hero terminal works on mobile
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(200);
  await page.click('button[title="Open the interactive terminal"]');
  await page.waitForSelector('[role="dialog"][aria-label="Portfolio terminal"]', { timeout: 3000 });
  check("mobile hero: terminal opens", true);
  await page.keyboard.press("Escape");
  await sleep(200);

  // Role match + quest + contact primary buttons on mobile
  await page.evaluate(() => document.getElementById("fit")?.scrollIntoView({ behavior: "instant", block: "center" }));
  await sleep(300);
  await clickText(page, "#fit button", "Run match");
  await sleep(300);
  check("mobile fit: Run match produces a score", /\b\d{2,3}\b/.test(await page.$eval("#fit", (el) => el.innerText)));

  await page.evaluate(() => document.getElementById("contact")?.scrollIntoView({ behavior: "instant", block: "center" }));
  await sleep(300);
  const contactOk = await page.$eval("#contact", (el) => {
    const wa = el.querySelector('a[href^="https://wa.me/"]');
    return Boolean(wa && /WhatsApp Oussama/.test(wa.textContent));
  });
  check("mobile contact: WhatsApp button visible", contactOk);

  // Interview with Virtual Oussama on mobile: 3D avatar visible, sticky while scrolling, reacts
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("open-interview")));
  await page.waitForSelector('[data-interview="open"]', { timeout: 4000 });
  await page.waitForFunction(() => document.querySelector('[data-interview="open"] [data-avatar="ready"]'), { timeout: 15000 });
  await sleep(500);
  const mIv = await page.evaluate(() => {
    const d = document.querySelector('[data-interview="open"]');
    const host = d.querySelector('[data-avatar="ready"]');
    const canvas = host?.querySelector("canvas");
    const stage = d.querySelector(".interview-stage")?.getBoundingClientRect();
    return {
      canvas: Boolean(canvas),
      cw: canvas ? Math.round(canvas.getBoundingClientRect().width) : 0,
      stageVisible: Boolean(stage && stage.top >= 0 && stage.bottom <= innerHeight),
      gridScrollable: (() => { const sc = d.querySelector("div.overflow-y-auto"); return sc ? sc.scrollHeight > sc.clientHeight + 40 : false; })(),
    };
  });
  check("mobile interview: 3D avatar canvas rendered + stage visible", mIv.canvas && mIv.cw >= 180 && mIv.stageVisible, JSON.stringify(mIv));
  // ask starter, then scroll the transcript to the bottom: sticky stage must stay visible
  await page.evaluate(() => {
    const d = document.querySelector('[data-interview="open"]');
    Array.from(d.querySelectorAll("button")).find((b) => b.textContent.includes("Tell me about yourself"))?.click();
  });
  let mPeakMouth = 0;
  for (let i = 0; i < 12; i++) {
    await sleep(160);
    mPeakMouth = Math.max(mPeakMouth, await page.evaluate(() => Number(document.querySelector('[data-interview="open"] [data-avatar="ready"]')?.dataset.mouth || 0)));
  }
  const mAfter = await page.evaluate(() => {
    const d = document.querySelector('[data-interview="open"]');
    const sc = d.querySelector("div.overflow-y-auto");
    sc.scrollTop = sc.scrollHeight;
    const stage = d.querySelector(".interview-stage").getBoundingClientRect();
    return { scrolled: sc.scrollTop > 40, stageVisible: stage.top >= 0 && stage.bottom <= innerHeight, mouth: Number(d.querySelector("[data-avatar='ready']")?.dataset.mouth || 0) };
  });
  check("mobile interview: avatar lip-syncs while speaking", mPeakMouth > 0.12, `peak=${mPeakMouth}`);
  check("mobile interview: avatar stays visible (sticky) while transcript scrolls", mAfter.scrolled && mAfter.stageVisible, JSON.stringify(mAfter));
  const stageM = await page.$('[data-interview="open"] .interview-stage');
  const boxM = await stageM.boundingBox();
  await page.touchscreen.tap(boxM.x + boxM.width / 2, boxM.y + boxM.height / 2);
  await sleep(200);
  check("mobile interview: tapping the avatar triggers a reaction", await page.evaluate(() => Number(document.querySelector('[data-interview="open"] [data-avatar="ready"]')?.dataset.react || 0) >= 1));
  await page.keyboard.press("Escape");
  await sleep(250);
  check("mobile interview: Escape closes + scroll released", await page.evaluate(() => !document.querySelector('[data-interview="open"]') && getComputedStyle(document.body).overflow !== "hidden"));

  // Mobile journey: scene occupies the top band, content sits below, no tether
  await page.evaluate(() => document.querySelector('[data-scene="1"]')?.scrollIntoView({ behavior: "instant", block: "center" }));
  await sleep(600);
  const mJourney = await page.evaluate(() => {
    const main = document.querySelector("main");
    const scene = document.querySelector(".eh-scene")?.getBoundingClientRect();
    const card = document.querySelector('[data-scene="1"] article')?.getBoundingClientRect();
    const path = document.querySelector(".tether path");
    return {
      padTop: parseFloat(getComputedStyle(main).paddingTop) || 0,
      sceneTop: scene ? Math.round(scene.top) : -1,
      sceneBottom: scene ? Math.round(scene.bottom) : -1,
      cardTop: card ? Math.round(card.top) : -1,
      tetherHidden: !path || path.style.opacity === "0",
      steps: document.querySelectorAll(".journey-step").length,
    };
  });
  check("mobile journey: scene is a full-height backdrop", mJourney.sceneTop === 0 && mJourney.sceneBottom >= 800, JSON.stringify(mJourney));
  check("mobile journey: content starts below the top band (padding-top)", mJourney.padTop >= 300, JSON.stringify(mJourney));
  check("mobile journey: 6 steps, tether off on phones", mJourney.steps === 6 && mJourney.tetherHidden, JSON.stringify(mJourney));

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check("mobile: no horizontal overflow after full flow", overflow <= 1, `${overflow}px`);
  check("mobile: no page errors", pageErrors.length === 0, pageErrors.join(" | ").slice(0, 300));
  check("mobile: no console errors", consoleErrors.length === 0, consoleErrors.join(" | ").slice(0, 300));

  await page.screenshot({ path: "/tmp/e2e-mobile-end.png" });
  await page.close();
}

async function main() {
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    await desktopSuite(browser);
    await mobileSuite(browser);
  } finally {
    await browser.close();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log("FAILED:");
    for (const f of failed) console.log(`  - ${f.name}${f.detail ? `: ${f.detail}` : ""}`);
    process.exit(1);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
