import type { Locator, Page } from '@playwright/test';

/**
 * Page object for the facet filter bar (Type, Status, Priority, Tags, Archive)
 * shown above the Backlog and the Board.
 */
export class FacetBar {
  readonly archive: Locator;
  readonly clear: Locator;

  constructor(private page: Page) {
    this.archive = page.getByTestId('facet-archive');
    this.clear = page.getByTestId('facet-clear');
  }

  /** The dropdown button for a facet. */
  button(facet: 'type' | 'status' | 'priority' | 'tag'): Locator {
    return this.page.getByTestId(`facet-${facet}`);
  }

  /** Open a facet's menu, tick or untick one value, and close the menu again. */
  async toggle(facet: 'type' | 'status' | 'priority' | 'tag', value: string) {
    await this.button(facet).click();
    await this.page
      .getByTestId(`facet-menu-${facet}`)
      .getByRole('checkbox', { name: value, exact: true })
      .click();
    await this.page.keyboard.press('Escape');
  }
}
