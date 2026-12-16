import { test, expect } from './fixtures';
import { FacetBar } from './pages/facet-bar';

test.describe('Facet filter bar', () => {
  test('a Type facet narrows the backlog', async ({ lif, backlogPage, page }) => {
    lif.create('A Bug', { status: 'todo', type: 'bug' });
    lif.create('A Task', { status: 'todo', type: 'task' });
    lif.create('A Feature', { status: 'todo', type: 'feature' });

    await backlogPage.goto(3);
    const facets = new FacetBar(page);

    await facets.toggle('type', 'bug');
    await expect(async () => {
      expect(await backlogPage.getItemTitles()).toEqual(['A Bug']);
    }).toPass({ timeout: 5_000 });

    // Values within one facet are alternatives
    await facets.toggle('type', 'task');
    await expect(backlogPage.itemRows).toHaveCount(2);

    await facets.clear.click();
    await expect(backlogPage.itemRows).toHaveCount(3);
  });

  test('facets combine with each other across facets', async ({ lif, backlogPage, page }) => {
    lif.create('Urgent Bug', { status: 'todo', type: 'bug', priority: 'high' });
    lif.create('Calm Bug', { status: 'todo', type: 'bug', priority: 'low' });
    lif.create('Urgent Task', { status: 'todo', type: 'task', priority: 'high' });

    await backlogPage.goto(3);
    const facets = new FacetBar(page);

    await facets.toggle('type', 'bug');
    await facets.toggle('priority', 'high');
    await expect(async () => {
      expect(await backlogPage.getItemTitles()).toEqual(['Urgent Bug']);
    }).toPass({ timeout: 5_000 });
  });

  test('completed children stay hidden until Archive is on', async ({
    lif,
    backlogPage,
    page
  }) => {
    const parentId = lif.create('Parent Epic', { status: 'todo', type: 'epic' });
    const openId = lif.create('Open Child', { status: 'todo', type: 'task' });
    const doneId = lif.create('Done Child', { status: 'todo', type: 'task' });
    lif.run(['update', openId, '--parent', parentId]);
    lif.run(['update', doneId, '--parent', parentId]);
    lif.update(doneId, { status: 'completed' });

    await backlogPage.goto(2);
    const facets = new FacetBar(page);
    await expect(page.locator(`.item-row[data-item-id="${doneId}"]`)).toHaveCount(0);
    await expect(facets.archive).toHaveAttribute('aria-pressed', 'false');

    await facets.archive.click();
    await expect(facets.archive).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(`.item-row[data-item-id="${doneId}"]`)).toBeVisible();
    await expect(backlogPage.itemRows).toHaveCount(3);
  });

  test('a nested match keeps its ancestors', async ({ lif, backlogPage, page }) => {
    const epicId = lif.create('Top Epic', { status: 'todo', type: 'epic' });
    const featureId = lif.create('Middle Feature', { status: 'todo', type: 'feature' });
    const bugId = lif.create('Deep Bug', { status: 'todo', type: 'bug' });
    lif.create('Unrelated Task', { status: 'todo', type: 'task' });
    lif.run(['update', featureId, '--parent', epicId]);
    lif.run(['update', bugId, '--parent', featureId]);

    await backlogPage.goto(4);
    await new FacetBar(page).toggle('type', 'bug');

    await expect(async () => {
      expect(await backlogPage.getItemTitles()).toEqual(['Top Epic', 'Middle Feature', 'Deep Bug']);
    }).toPass({ timeout: 5_000 });
  });

  test('facets persist in the URL across a reload', async ({ lif, backlogPage, page }) => {
    lif.create('Keep Bug', { status: 'todo', type: 'bug' });
    lif.create('Drop Task', { status: 'todo', type: 'task' });

    await backlogPage.goto(2);
    const facets = new FacetBar(page);
    await facets.toggle('type', 'bug');
    await facets.archive.click();

    await expect(page).toHaveURL(/[?&]type=bug(&|$)/);
    await expect(page).toHaveURL(/[?&]archive=1(&|$)/);

    await page.reload();
    await expect(async () => {
      expect(await backlogPage.getItemTitles()).toEqual(['Keep Bug']);
    }).toPass({ timeout: 10_000 });
    await expect(facets.button('type')).toContainText('1');
    await expect(facets.archive).toHaveAttribute('aria-pressed', 'true');
  });

  test('facets apply on the board, which keeps its Completed column', async ({
    lif,
    boardPage,
    page
  }) => {
    lif.create('Todo Bug', { status: 'todo', type: 'bug' });
    lif.create('Todo Task', { status: 'todo', type: 'task' });
    lif.create('Done Bug', { status: 'completed', type: 'bug' });

    await boardPage.goto();
    await boardPage.waitForItemInColumn('Done Bug', 'completed');
    const facets = new FacetBar(page);
    await expect(facets.archive).toHaveCount(0);

    await facets.toggle('type', 'bug');
    await expect(async () => {
      expect(await boardPage.getColumnTitles('todo')).toEqual(['Todo Bug']);
      expect(await boardPage.getColumnTitles('completed')).toEqual(['Done Bug']);
    }).toPass({ timeout: 5_000 });
  });
});
