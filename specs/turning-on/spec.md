# turning-on

## Purpose

pebble is on or off in one tab, and the person says which by pressing its action.

## Requirements

### Requirement: A press of the action turns pebble on or off in that tab

A press of the action of pebble in a tab where it is off SHALL turn it on in that tab, and a press in a tab where it is on SHALL turn it off there. A press SHALL change nothing in another tab.

#### Scenario: A press on a page

- **WHEN** the person presses the action in one of two open tabs, and then moves the pointer over a part of each page
- **THEN** the part is outlined in the tab where the action was pressed, and nothing is outlined in the other

#### Scenario: A second press

- **WHEN** pebble is on in two tabs, the person presses the action again in one of them, and then moves the pointer over a part of each page
- **THEN** nothing is outlined in the tab of the press, and the part is outlined in the other

### Requirement: Off leaves nothing of pebble in the page

When pebble turns off, the page SHALL hold the elements and the attributes that it would hold without pebble, the element that had the focus before the tooltip took it SHALL have it again without a scroll of the page, and clicks and keys SHALL do on the page what they do without pebble.

#### Scenario: Turned off while a tooltip stands

- **WHEN** a field of the page has the focus and is scrolled out of the window, and the person turns pebble on, picks a part, writes into the tooltip and turns pebble off
- **THEN** the HTML of the page is what it was before the first press, the page is scrolled as far as before, the field of the page has the focus, a letter that is typed goes into that field, and a click on a button of the page does what the page made it for

### Requirement: Each load of a page starts with pebble off

pebble SHALL be off in a tab after its page is loaded again or another page is opened in it, until the action is pressed again.

#### Scenario: The page is loaded again

- **WHEN** pebble is on in two tabs, and the person loads the page again in the first and opens another page of the same site in the second
- **THEN** the part under the pointer is not outlined in either tab, and is outlined after one press of the action

### Requirement: The action tells when pebble cannot be turned on

When the browser refuses pebble a page, the action SHALL show the mark `!` and the title `이 페이지에서 켜지 못했어요` in that tab, until another page is opened in the tab or a later press turns pebble on there.

#### Scenario: A page of the browser itself

- **WHEN** the person presses the action on a page of `chrome://`, and then on a page of a site in another tab
- **THEN** the action shows the mark and that title in the first tab, and no mark and the title `pebble` in the second

#### Scenario: Another page after a refused one

- **WHEN** the person presses the action on a page of `chrome://`, goes to another tab and back, and then opens a page of a site in that tab
- **THEN** the action shows the mark until that page is opened, and then no mark and the title `pebble`

#### Scenario: Another page opens at the press

- **WHEN** the person presses the action, a page of another site opens in the tab before pebble reached the page of the press, and the person presses the action again
- **THEN** after the first press the action shows the mark and that title and nothing is outlined, and after the second the part under the pointer is outlined and the action shows no mark and the title `pebble`
