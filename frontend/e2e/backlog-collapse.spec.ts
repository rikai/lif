import { test, expect } from './fixtures';

/**
 * Backlog parents can be collapsed. They start expanded; collapsed IDs persist in
 * localStorage under lif-backlog-collapsed.
 */
test.describe('Backlog collapse', () => {
  test('collapsing a parent hides its children and shows their count', async ({
    lif,
    backlogPage,
    page
  }) => {
    const parent = lif.create('Parent Feature', { status: 'todo', type: 'feature' });
    for (const title of ['Child One', 'Child Two']) {
      const child = lif.create(title, { status: 'todo', type: 'task' });
      lif.run(['update', child, '--parent', parent]);
    }

    await backlogPage.goto(3);

    const toggle = backlogPage.collapseToggle('Parent Feature');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await toggle.click();
    await expect(backlogPage.itemRows).toHaveCount(1);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle.getByTestId('hidden-count')).toHaveText('2');
    // The toggle does not select the item.
    await expect(page).not.toHaveURL(/item=/);

    await toggle.click();
    await expect(backlogPage.itemRows).toHaveCount(3);
  });

  test('the collapsed state survives a reload', async ({ lif, backlogPage, page }) => {
    const parent = lif.create('Parent Feature', { status: 'todo', type: 'feature' });
    const child = lif.create('Child Task', { status: 'todo', type: 'task' });
    lif.run(['update', child, '--parent', parent]);

    await backlogPage.goto(2);
    await backlogPage.collapseToggle('Parent Feature').click();
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('lif-backlog-collapsed')))
      .toBe(JSON.stringify([parent]));

    await page.reload();
    await backlogPage.waitForItem('Parent Feature');
    await expect(backlogPage.itemRows).toHaveCount(1);
  });

  test('a filter shows a matching child under a collapsed parent', async ({
    lif,
    backlogPage,
    page
  }) => {
    const parent = lif.create('Parent Feature', { status: 'todo', type: 'feature' });
    const child = lif.create('Special Child', { status: 'todo', type: 'task' });
    lif.run(['update', child, '--parent', parent]);

    await backlogPage.goto(2);
    await backlogPage.collapseToggle('Parent Feature').click();
    await expect(backlogPage.itemRows).toHaveCount(1);

    await page.getByTestId('filter-input').fill('Special');
    await expect(async () => {
      expect(await backlogPage.getItemTitles()).toEqual(['Parent Feature', 'Special Child']);
    }).toPass({ timeout: 5_000 });
  });

  test('a ?item= link expands the ancestors of that item', async ({ lif, backlogPage, page }) => {
    const parent = lif.create('Parent Feature', { status: 'todo', type: 'feature' });
    const child = lif.create('Linked Child', { status: 'todo', type: 'task' });
    lif.run(['update', child, '--parent', parent]);

    await backlogPage.goto(2);
    await backlogPage.collapseToggle('Parent Feature').click();
    await expect(backlogPage.itemRows).toHaveCount(1);

    await page.goto(`${lif.baseURL}/?item=${child}`);
    await expect(backlogPage.itemRows).toHaveCount(2, { timeout: 10_000 });
    await expect(backlogPage.collapseToggle('Parent Feature')).toHaveAttribute(
      'aria-expanded',
      'true'
    );
  });

  test('collapse all and expand all act on a whole section', async ({ lif, backlogPage, page }) => {
    const epic = lif.create('Big Epic', { status: 'todo', type: 'epic' });
    const feature = lif.create('Mid Feature', { status: 'todo', type: 'feature' });
    const task = lif.create('Leaf Task', { status: 'todo', type: 'task' });
    lif.run(['update', feature, '--parent', epic]);
    lif.run(['update', task, '--parent', feature]);

    await backlogPage.goto(3);

    await page.getByRole('button', { name: 'Collapse all in Todo' }).click();
    await expect(backlogPage.itemRows).toHaveCount(1);

    await page.getByRole('button', { name: 'Expand all in Todo' }).click();
    await expect(backlogPage.itemRows).toHaveCount(3);
  });
});
