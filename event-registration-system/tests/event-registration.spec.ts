import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const SCREENSHOTS_DIR = path.resolve(process.cwd(), "screenshots");
fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

const ORGANISER_EMAIL = "organiser@eventgrid.demo";
const ORGANISER_PASSWORD = process.env.E2E_ORGANISER_PASSWORD || "OrganiserPass!2026";
const RUN_ID = Date.now();

test.describe("EventGrid — Complete E2E Suite (Scenarios A–K)", () => {
  test("A–E, F–I, J, K: public site, auth, seat limit, waitlist, duplicates, RBAC, and concurrency", async ({
    page,
    request,
    browser
  }) => {
    // ── A. Open the public event website ─────────────────────────────
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Curated tech events/i })).toBeVisible();
    await expect(
      page.locator("#featured").getByTestId("event-card-evt-agentic-ai")
    ).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, "desktop-home.png") });

    // Mobile overflow & screenshot check
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(mobileOverflow).toBe(true);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, "mobile-home.png") });
    await page.setViewportSize({ width: 1440, height: 900 });

    // ── J (part 1). Open organiser dashboard unauthenticated -> Denied ──
    await page.goto("/organiser");
    await expect(page.getByTestId("organiser-access-denied")).toBeVisible();
    const unauthApi = await request.get("/api/organiser/overview");
    expect(unauthApi.status()).toBe(401);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, "access-denied.png") });

    // ── B. Register a new participant user ───────────────────────────
    const userEmail = `asha.${RUN_ID}@example.com`;
    const userPass = "SecurePass!2026";
    await page.goto("/register");
    await page.fill("#auth-name", "Asha Rao");
    await page.fill("#auth-email", userEmail);
    await page.fill("#auth-password", userPass);
    await page.getByRole("button", { name: /Create Account/i }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByText("Asha Rao")).toBeVisible();

    // Logout to test C explicitly
    await page.getByRole("button", { name: /Log Out/i }).click();
    await expect(page.getByRole("link", { name: /Log In/i })).toBeVisible();

    // ── C. Log in as participant ─────────────────────────────────────
    await page.goto("/login");
    await page.fill("#auth-email", userEmail);
    await page.fill("#auth-password", userPass);
    await page.getByRole("button", { name: /Sign In/i }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByText("Asha Rao")).toBeVisible();

    // ── J (part 2). Participant cannot access organiser dashboard ────
    await page.goto("/organiser");
    await expect(page.getByTestId("organiser-access-denied")).toBeVisible();
    const participantApi = await page.request.get("/api/organiser/overview");
    expect(participantApi.status()).toBe(403);

    // ── D & E. Register for an event with available seats & verify ───
    // evt-agentic-ai starts with capacity = 2
    await page.goto("/events/evt-agentic-ai");
    await page.fill("#reg-phone", "+91 98765 43210");
    await page.getByRole("button", { name: /Confirm Registration/i }).click();
    const resultCard = page.getByTestId("registration-result");
    await expect(resultCard).toBeVisible();
    await expect(resultCard).toContainText(/Confirmed/i);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, "desktop-event-detail.png") });

    // ── I. Attempt duplicate registration -> rejected ────────────────
    await page.getByRole("button", { name: /Register Another Attendee/i }).click();
    await page.fill("#reg-fullname", "Asha Rao");
    await page.fill("#reg-email", userEmail);
    await page.fill("#reg-phone", "+91 98765 43210");
    await page.getByRole("button", { name: /Confirm Registration/i }).click();
    await expect(page.getByTestId("registration-error")).toContainText(/already registered/i);

    // ── F. Fill remaining seat (seat 2 of 2) ─────────────────────────
    const seat2Email = `vikram.${RUN_ID}@example.com`;
    const seat2Res = await request.post("/api/registrations", {
      data: {
        eventId: "evt-agentic-ai",
        fullName: "Vikram Nair",
        email: seat2Email,
        phone: "+91 98111 22334"
      }
    });
    expect(seat2Res.status()).toBe(201);
    const seat2Body = await seat2Res.json();
    expect(seat2Body.registration.status).toBe("confirmed");

    // ── G & H. Attempt another registration -> waiting list #1 ───────
    const waitEmail = `meera.${RUN_ID}@example.com`;
    await page.goto("/events/evt-agentic-ai");
    await expect(page.getByRole("button", { name: /Join Waiting List/i })).toBeVisible();
    await page.fill("#reg-fullname", "Meera Kulkarni");
    await page.fill("#reg-email", waitEmail);
    await page.fill("#reg-phone", "+91 97000 12345");
    await page.getByRole("button", { name: /Join Waiting List/i }).click();
    await expect(page.getByTestId("registration-result")).toContainText(/Waitlisted.*#1/i);

    // ── Sign in as Organiser, test dashboard & Scenario K ────────────
    const orgCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const orgPage = await orgCtx.newPage();
    await orgPage.goto("/login?next=/organiser");
    await orgPage.fill("#auth-email", ORGANISER_EMAIL);
    await orgPage.fill("#auth-password", ORGANISER_PASSWORD);
    await orgPage.getByRole("button", { name: /Sign In/i }).click();
    await expect(orgPage).toHaveURL("/organiser");
    await expect(orgPage.getByRole("heading", { name: /Organiser Dashboard/i })).toBeVisible();

    // Create fresh event with capacity 2, fill 1 seat, then race 5 concurrent requests for the final seat!
    const createRes = await orgPage.request.post("/api/organiser/events", {
      data: {
        title: `Concurrency Race Lab ${RUN_ID}`,
        description: "Stress testing simultaneous requests competing for a single final seat.",
        category: "Full Stack",
        eventDate: "2027-05-10T10:00:00.000Z",
        venue: "Main Auditorium",
        capacity: 2,
        featured: false
      }
    });
    expect(createRes.status()).toBe(201);
    const raceEventId = (await createRes.json()).event.id;

    // Fill 1 of 2 seats so exactly ONE seat remains
    const firstSeat = await request.post("/api/registrations", {
      data: {
        eventId: raceEventId,
        fullName: "First Seat Holder",
        email: `first.${RUN_ID}@example.com`,
        phone: "+91 90000 11111"
      }
    });
    expect(firstSeat.status()).toBe(201);
    expect((await firstSeat.json()).registration.status).toBe("confirmed");

    // ── K. 5 simultaneous requests competing for the final seat ──────
    const contenders = Array.from({ length: 5 }, (_, i) =>
      request.post("/api/registrations", {
        data: {
          eventId: raceEventId,
          fullName: `Racer ${i + 1}`,
          email: `racer${i + 1}.${RUN_ID}@example.com`,
          phone: `+91 90000 2222${i}`
        }
      })
    );
    const raceResponses = await Promise.all(contenders);
    const raceBodies = await Promise.all(raceResponses.map((r) => r.json()));

    expect(raceResponses.every((r) => r.status() === 201)).toBe(true);
    const confirmedWinners = raceBodies.filter((b) => b.registration.status === "confirmed");
    const waitlistedOthers = raceBodies.filter((b) => b.registration.status === "waitlisted");

    expect(confirmedWinners.length).toBe(1);
    expect(waitlistedOthers.length).toBe(4);
    const positions = waitlistedOthers.map((w) => w.registration.waitlistPosition).sort((a, b) => a - b);
    expect(positions).toEqual([1, 2, 3, 4]);

    // Verify organiser sees accurate totals and auto-promotion works when cancelling a confirmed attendee
    await orgPage.reload();
    await expect(orgPage.getByText(/Meera Kulkarni/)).toBeVisible();
    await orgPage.screenshot({ path: path.join(SCREENSHOTS_DIR, "desktop-organiser.png") });

    // Cancel Asha's confirmed seat -> Meera (#1) should promote to confirmed automatically!
    await page.goto("/my-registrations");
    await page
      .locator("article", { hasText: userEmail })
      .getByRole("button", { name: /Cancel/i })
      .click();
    await expect(page.getByText(/automatically promoted/i)).toBeVisible();

    await orgCtx.close();
  });
});
