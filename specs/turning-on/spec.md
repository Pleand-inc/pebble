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

### Requirement: Without the access each load of a page starts with pebble off

Where pebble does not have the access to the address of a page, it SHALL be off in a tab after its page is loaded again or another page is opened in it, until the action is pressed again.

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

### Requirement: pebble asks once for the access to an address

When pebble is turned on at an address to which it does not have the access, and the server keeps a draft for the page, the hint SHALL say `허용하면 새로고침해도 바꾼 화면이 보여요` with the buttons `허용` and `닫기`. The press of `허용` SHALL ask Chrome for the access to that one address, with its port. pebble SHALL ask at an address once, whatever the person answers, until another server is connected or the address of the server is cleared.

#### Scenario: The access is given

- **WHEN** the person turns pebble on at an address with a port, for a server that keeps a draft, and presses `허용`, and Chrome gives the access
- **THEN** the hint said that sentence, Chrome was asked for that address alone, the question goes, and it does not come again after pebble is turned off and on

#### Scenario: The access is refused

- **WHEN** the person presses `허용` and refuses the access that Chrome asks about, turns pebble on at another address and presses `닫기` there, and turns pebble off and on at both
- **THEN** pebble goes on with the draft, it has the access to the server alone, and the question comes at neither again

#### Scenario: The question after the address was cleared

- **WHEN** the person pressed `닫기` at the question, clears the address of the server, connects it again and turns pebble on
- **THEN** the question comes again

#### Scenario: A server without a draft asks for nothing

- **WHEN** the person turns pebble on for a server that keeps no draft
- **THEN** the question does not come

### Requirement: With the access pebble stays on in its tab

Where pebble has the access to the address of a page, it SHALL stay on in the tab when the page is loaded again and when another page of that address is opened in it, also after a page of another address, until the action is pressed. In another tab and at another address it SHALL be off until it is turned on there.

#### Scenario: A load and another page of the address

- **WHEN** pebble has the access to the address, a draft is drawn, the person loads the page again, opens another page of the address, and opens a page of the address in a new tab
- **THEN** the draft is drawn after the load and on the other page without a press, with the bar, and the new tab holds nothing of pebble

#### Scenario: Off stays off

- **WHEN** pebble has the access to the address and is on, the person presses the action and loads the page again
- **THEN** the page is the original and holds nothing of pebble

#### Scenario: Another address and back

- **WHEN** pebble is on with the access to one address, and the person opens a page of another address in the tab and then one of the first
- **THEN** the page of the other address holds nothing of pebble, and pebble is on after the return

### Requirement: The original is not seen before the draft

When pebble stays on in a tab over a load, the page SHALL not be shown before the draft of before is drawn on what stands there, and SHALL be shown after 1 second at the latest, whatever pebble waits for. A page in a tab where pebble is off SHALL be shown as without pebble.

#### Scenario: The first picture after a load

- **WHEN** pebble stays on over a load, with a draft that changes a look and a text of a page whose second half arrives half a second after the first
- **THEN** no picture of the page shows the original look or the original text, in the first half and in the second

#### Scenario: A worker that does not answer

- **WHEN** the worker of the extension answers nothing at a load
- **THEN** the page is shown after 1 second at the latest

#### Scenario: A tab with pebble off while the worker does not answer

- **WHEN** pebble is on in one tab with the access to the address, the worker answers nothing, and the person opens a page of the address in another tab
- **THEN** no picture of that page is without its content
