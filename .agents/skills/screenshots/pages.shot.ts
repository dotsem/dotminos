import process from 'node:process';
import { capture, test } from './capture';

const paths = (process.env.SCREENSHOT_PATHS || '/').split(' ');

for (const path of paths) {
	test(`page ${path}`, async ({ page }) => {
		await page.goto(path);
		await capture(page, path.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '') || 'home');
	});
}
