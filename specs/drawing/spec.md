# drawing

## Purpose

While pebble is on, the changes that the server keeps as the draft of the site are drawn over the open page.

## Requirements

### Requirement: A change shows at once

When an answer carries a draft, pebble SHALL draw its changes over the open page without a load of the page, in each tab of that address in which pebble is on.

#### Scenario: A change of the looks

- **WHEN** the server answers words of the tooltip with a draft whose change sets the color and the padding of a class, and the color of a part for a window of 600 pixels or less
- **THEN** each element of the class has that color and that padding, in a second tab with pebble on too, the part has its color of before in a window of 1,000 pixels and the new one in a window of 500, and the page was not loaded again

#### Scenario: A change of a text and of an image

- **WHEN** the draft changes one of the two texts of a paragraph that holds a link between them, and the address of an image that also names addresses for other sizes
- **THEN** the paragraph shows the new text at its place, with the spaces around it, the other text and the link as they were, and the image shows the new address

#### Scenario: An element that moves and one that is taken out

- **WHEN** the draft moves one section before another one, moves a second to the end of the other side of the page, and takes a third out
- **THEN** the first stands before that section, the second is the last in its new place, the third is not in the page, and each element that moved is the element of before with its listeners

### Requirement: The draft is asked for when pebble is turned on

When pebble is turned on in a page or stays on over a load, it SHALL ask the server for the draft with the whole address of the page, once, and SHALL draw it.

#### Scenario: The person turns pebble on

- **WHEN** the server keeps a draft and the person turns pebble on in a page
- **THEN** the draft is drawn, and the server was asked for it once with the whole address of the page

#### Scenario: The draft changed while the page was loaded

- **WHEN** pebble stays on over a load, and the server keeps one change more than before
- **THEN** the page shows both changes, and the server was asked once for that load

### Requirement: A product is changed wherever it stands

A state of a product SHALL change its name, its price and its summary in each list of the page that holds the product and on its own page, where the shop wrote the old ones in the markup of cafe24. The price SHALL take the form of the old one. A former price and another product SHALL stay as they are.

#### Scenario: A change of a product

- **WHEN** the draft gives a product another name, price and summary, and one page shows the product in two lists beside another one of the same price and with a former price, and another page is that of the product
- **THEN** both pages show the three new texts where the old ones stood, with the price as `12,900원`, and nothing else is changed

### Requirement: The newest change wins

Where two changes set the same thing, the newer one SHALL win, whatever their selectors are. A change SHALL win over a rule of the page, also over one with `!important` that stands in no cascade layer. A look that the page sets with `!important` in the attribute `style` of an element SHALL stay. The order SHALL be that of the list of the server, whose last change is the newest.

#### Scenario: Looks that meet

- **WHEN** the page sets a color for an id with `!important`, the first change sets the color with a selector of three ids, and the second with the name of the element
- **THEN** the element has the color of the second change

#### Scenario: A look in the attribute of an element

- **WHEN** a change sets the color of two elements, of which one has a color in its attribute `style`, and the other a color with `!important` there
- **THEN** the first has the color of the change, and the second its own

#### Scenario: Texts, images and places that meet

- **WHEN** two changes give one text, one image and one product another value each, and the first takes an element out that the second moves
- **THEN** the page shows the values of the second, and the element stands where the second put it

### Requirement: A state holds where it reaches

A state with the reach `everywhere` SHALL hold on each page of the address. One with the reach `page` SHALL hold on the pages whose path fits one of its `pages`, read as `URLPattern` reads a `pathname`, and when it has no `pages`, on the pages with the path of the page of its change, whatever their query is.

#### Scenario: A look of one kind of page

- **WHEN** a draft holds a state for everywhere, one for the two patterns `/shelf` and `/list/*`, one for the pattern `/목록/:name`, and one of the reach `page` without `pages`, and the person opens a page of each of these patterns, the page of the change with another query, and a page of another path
- **THEN** the first is drawn on each of them, and each other one on its own pages alone

### Requirement: A value of a server stays a value

pebble SHALL set each selector, each condition, each property and each text of a server for itself, so that none of them can hold a rule, a declaration or an element more.

#### Scenario: Values that hold more than one thing

- **WHEN** a draft holds a selector, a condition and a value of a property that each close their rule and open another that hides the page, a value that ends its declaration and begins another, and a text with the markup of an image and of a script
- **THEN** neither the page nor the element of the value is hidden, the paragraph shows the characters of the text, and no element and no request came from it

### Requirement: What cannot be drawn is left out and told

pebble SHALL leave out a state of a kind that it does not know, one without a field that its kind needs, one with a selector, a condition or a path that it cannot read, and a property that Chrome does not take. It SHALL draw the others, and SHALL say `그리지 못한 변경이 있어요. 모두 <count>곳이에요` with the count of these states, in the hint once for a draft and in the list of `반영`.

#### Scenario: States that cannot be read

- **WHEN** a change holds one state of each of these faults, one look with a property that Chrome does not take beside one that it takes, and one state that is right
- **THEN** the right state and the right property are drawn, the sentence is said with the count of the others at both places, and after a pick and Escape the hint is the usual one

#### Scenario: A selector that finds nothing

- **WHEN** a draft holds a state whose selector finds nothing on the open page
- **THEN** the others are drawn, and the sentence is not said

### Requirement: The draft stands when the page draws a part anew

When a script of the page puts in new elements, writes a text or the address of an image again, or sets its own style sheets, the draft SHALL be drawn on what stands there now, before the browser shows it.

#### Scenario: A list that is drawn again

- **WHEN** a draft of each kind of state is drawn, and the page replaces the part that holds all of it with a new copy of the original
- **THEN** the new part shows the draft, and no picture of the page showed the original in between

#### Scenario: A page that writes over the draft

- **WHEN** the page writes a text and the address of an image of the draft again, and gives itself another list of style sheets
- **THEN** the draft is drawn with the text and the address, the sheets of the page hold too, and no picture of the page showed the original in between

#### Scenario: A page that always puts its text back

- **WHEN** the page puts its text back each time that the text changes
- **THEN** the page goes on answering to the person

### Requirement: A place is that of the page without the draft

pebble SHALL read a selector that goes by the places of elements, as `section:nth-child(3)`, and one that goes by the address of an image, as `img[src="/cup.png"]`, in the page as it is without the draft. What the draft moved, took out or gave another address SHALL not change what such a selector of another change finds.

#### Scenario: A look after an element before it was taken out

- **WHEN** the first change colors the third section by its place, the second takes the second section out, the third moves the third section to the top, and the fourth changes the text of the third section by its place
- **THEN** that section, which stands at the top now, has the color and the new text, and no other section has either

#### Scenario: A look of an image that has another address

- **WHEN** the first change gives an image another address, and the second sets the width of the image by a selector with its address of before
- **THEN** the image has the new address and that width

### Requirement: An older draft does not come back

pebble SHALL leave out a draft whose `revision` is smaller than that of the one that it drew for the address.

#### Scenario: Answers that arrive in another order

- **WHEN** the server gives a draft of the revision 5, and an answer that arrives after it holds one of the revision 4
- **THEN** the page and the list of `반영` show the draft of 5

### Requirement: A change that is on the site is not drawn

pebble SHALL not draw a change that has `merged`.

#### Scenario: The site took a change

- **WHEN** a draft holds a change with `merged` that takes out the second section by its place, and one without
- **THEN** the page has its second section, and the other change is drawn

### Requirement: Off shows the original

When pebble is turned off, the page SHALL be what it is without the draft.

#### Scenario: Turned off with each kind of state

- **WHEN** a draft with each kind of state is drawn, and the person turns pebble off
- **THEN** the HTML of the page and the computed style of each of its elements are those of before pebble was turned on, and a text that the page writes then stays

### Requirement: A draft belongs to its address and its server

pebble SHALL draw the draft of a page on pages of the same origin alone. When the person connects another server or clears the address, the draft SHALL go from each page.

#### Scenario: A draft beside a page of another address

- **WHEN** pebble is on in two tabs with pages of two addresses, and the server answers words about the one with a draft
- **THEN** the other page is as it was

#### Scenario: The server is cleared

- **WHEN** a draft is drawn in two tabs, and the person presses `연결 해제`
- **THEN** both pages are the original, and the bar holds the two tools of a server without a draft

#### Scenario: Another server is connected

- **WHEN** a draft is drawn, and the person connects another server, which keeps another draft with a smaller `revision`
- **THEN** the page shows the draft of the other server alone
