import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { experience, research } from './projects';
import { interpolateCool, interpolateCoolRGB } from '$lib/utils/color';

const STATIC_DIR = path.resolve(import.meta.dirname, '../../../static');

describe('portfolio data integrity', () => {
	it('preserves core experience companies and lead visualization role', () => {
		const companies = experience.map((s) => s.company);
		expect(companies).toEqual(['Atlassian', 'Chartio', 'Two Six Labs']);
		expect(experience.some((s) => s.role.includes('Lead Visualization Engineer'))).toBe(true);
	});

	it('every project has valid copy, links, tags, and an existing static image asset', () => {
		const allProjects = experience.flatMap((s) => s.projects);
		expect(allProjects.length).toBeGreaterThanOrEqual(9);

		for (const project of allProjects) {
			expect(project.title.trim().length).toBeGreaterThan(0);
			expect(project.description.trim().length).toBeGreaterThan(20);
			expect(project.href).toMatch(/^https:\/\//);
			expect(project.tags.length).toBeGreaterThan(0);
			expect(project.image).toMatch(/^\/images\/projects\//);

			const assetPath = path.join(STATIC_DIR, project.image.replace(/^\//, ''));
			expect(existsSync(assetPath), `Missing static image: ${project.image}`).toBe(true);
		}
	});

	it('preserves research highlights with external links', () => {
		expect(research.length).toBeGreaterThanOrEqual(3);
		for (const item of research) {
			expect(item.title.trim().length).toBeGreaterThan(0);
			expect(item.description.trim().length).toBeGreaterThan(10);
			expect(item.href).toMatch(/^https:\/\//);
		}
	});
});

describe('color interpolation utility', () => {
	it('clamps t to [0, 1] and formats CSS rgb strings', () => {
		expect(interpolateCoolRGB(-1)).toEqual(interpolateCoolRGB(0));
		expect(interpolateCoolRGB(2)).toEqual(interpolateCoolRGB(1));
		expect(interpolateCool(0.5)).toMatch(/^rgb\(\d+,\d+,\d+\)$/);
	});
});
