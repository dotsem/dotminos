import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import settings from './project.inlang/settings.json';

// why: Paraglide falls back to the base language without an error, so a gap only shows up in the app
type Message = string | { match: Record<string, string> }[];

const { baseLocale, locales } = settings;

function messagesIn(locale: string): [string, Message][] {
	const file = path.join(import.meta.dirname, 'messages', `${locale}.json`);
	return Object.entries(JSON.parse(readFileSync(file, 'utf8')) as Record<string, Message>);
}

const textsOf = (message: Message) =>
	typeof message === 'string'
		? [message]
		: message.flatMap((variants) => Object.values(variants.match));

const placeholdersOf = (message: Message) => [
	...new Set(textsOf(message).flatMap((text) => text.match(/\{[^}]+\}/g) ?? []))
];

const placeholdersByKey = (locale: string) =>
	Object.fromEntries(
		messagesIn(locale).map(([key, message]) => [key, placeholdersOf(message).sort()])
	);

test.each(locales.filter((locale) => locale !== baseLocale))(
	'%s has the same keys and placeholders as the base language',
	(locale) => {
		expect(placeholdersByKey(locale)).toEqual(placeholdersByKey(baseLocale));
	}
);

test.each(locales)('%s has no empty messages', (locale) => {
	const empty = messagesIn(locale)
		.filter(([, message]) => textsOf(message).some((text) => text.trim() === ''))
		.map(([key]) => key);

	expect(empty).toEqual([]);
});
