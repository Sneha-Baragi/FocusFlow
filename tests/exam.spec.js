const { test, expect } = require('@playwright/test');

test.describe('FocusFlow Exam Flow', () => {

    test('Student can login and see dashboard', async ({ page }) => {
        await page.goto('http://localhost:3000/login');

        // Fill login form
        await page.fill('input[type="email"]', 'john@example.com'); // Mock user
        await page.fill('input[type="password"]', 'password123');
        await page.click('button[type="submit"]');

        // Expect dashboard
        await expect(page).toHaveURL(/.*dashboard/);
        await expect(page.locator('text=Welcome, John')).toBeVisible();
    });

    test('Exam session initializes camera', async ({ page }) => {
        // Assumption: logged in state or mocked
        await page.goto('http://localhost:3000/student/dashboard');
        await page.click('text=Start Exam');

        // Check for camera permission request or video element
        const video = page.locator('video');
        await expect(video).toBeVisible();
    });

});
