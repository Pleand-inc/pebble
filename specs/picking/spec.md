# picking

## Purpose

While pebble is on, the person points at a part of the page and picks it. A part is one element of the page.

## Requirements

### Requirement: The part under the pointer is outlined

While `의견 남기기` is on, an outline SHALL stand around the innermost element under the pointer, also when that element stands in an open shadow root, and around nothing when the pointer is outside the page or over something of pebble. The page SHALL go on showing what it shows under the pointer.

#### Scenario: The pointer moves from part to part

- **WHEN** the pointer moves over a word inside a paragraph, then over the paragraph beside that word, and then out of the page
- **THEN** the box of the outline is that of the word, then that of the paragraph, and then there is no outline

#### Scenario: A part inside an open shadow root

- **WHEN** the pointer moves over an element that stands in an open shadow root of the page
- **THEN** the box of the outline is that of the element, and not that of the element that holds the shadow root

#### Scenario: A menu that the page opens under the pointer

- **WHEN** the page shows a menu while the pointer is over its heading, and the pointer moves over the heading and then over an entry of the menu
- **THEN** the menu is shown, and the box of the outline is that of the entry

#### Scenario: The pointer over the tooltip

- **WHEN** a tooltip covers a part of the page and the pointer moves over the tooltip
- **THEN** only the picked part is outlined

#### Scenario: The pointer over the bar, the list and a pin

- **WHEN** the pointer moves over a part of the page and then over the bar, over the list of `반영` and over a pin
- **THEN** nothing is outlined while it is over one of the three

### Requirement: An outline stays around its part

An outline SHALL stand around the box that its part has now, when the page scrolls and when the page moves the part or changes its size. After a scroll under a pointer at rest, the outlined part SHALL be the one that is under the pointer now.

#### Scenario: The page scrolls under a pointer at rest

- **WHEN** the pointer rests on a part and the page is scrolled until another part is under it
- **THEN** the box of the outline is that of the other part

#### Scenario: The page scrolls after a pick

- **WHEN** a part is picked and the page is scrolled by less than its distance to the edge of the window
- **THEN** the box of the outline of the picked part is the new box of the part

#### Scenario: The page changes the part

- **WHEN** a part is picked, and the page then moves it and makes it larger
- **THEN** the box of the outline of the picked part is the new box of the part

### Requirement: The outline of a large part is inside the window

Where a part goes beyond an edge of the window, the outline SHALL stand at that edge.

#### Scenario: A part larger than the window

- **WHEN** the pointer moves over a part that is wider and higher than the window
- **THEN** the box of the outline is the window

### Requirement: The outline is seen on every color

The outline SHALL be drawn with two lines side by side, one light and one dark, so that on every color one of them has a contrast of 3 to 1 or more.

#### Scenario: Every shade of the page

- **WHEN** the colors of the two lines, which lie side by side inside the box of the outline, are compared with each shade from black to white
- **THEN** for each shade one of the two has a contrast of 3 to 1 or more

### Requirement: A click picks the part in place of what it would do on the page

While `의견 남기기` is on, a click of the main button of the pointer or a tap of a finger SHALL pick the outlined part, and SHALL do nothing else on the page: the page SHALL not get the press, no link SHALL open, no form SHALL be sent, and the focus SHALL not go to the part. A press that goes down over one part and up over another SHALL pick the second, and SHALL select no text and drag nothing. Listeners that the page put at its window, in the capturing phase, before pebble was turned on are the one exception: they get the press first.

#### Scenario: A link that the page listens to

- **WHEN** the person clicks a link on which the page listens to `pointerdown`, `mousedown`, `focus`, `pointerup`, `mouseup` and `click`
- **THEN** the link is picked, the tab stays at its address, and none of the listeners ran

#### Scenario: A button that sends a form

- **WHEN** the person clicks the button of a form
- **THEN** the button is picked and the form is not sent

#### Scenario: A button that is disabled

- **WHEN** the person clicks a button that the page disabled
- **THEN** the button is picked

#### Scenario: A tap of a finger

- **WHEN** the person taps a link with a finger, and the page listens on it to `touchstart`, `touchend`, `pointerdown` and `click`
- **THEN** the link is picked, the tab stays at its address, and none of the listeners ran

#### Scenario: A press that ends over another part

- **WHEN** the person presses the main button on one paragraph, moves the pointer to another paragraph and lets the button go
- **THEN** the second paragraph is picked, and no text of the page is selected

### Requirement: Other presses stay with the page

While pebble is on, a press of another button than the main one, and a click that a script of the page makes, SHALL reach the page and pick nothing.

#### Scenario: The secondary button and the middle button

- **WHEN** the person presses the secondary button and then the middle button on a part on which the page listens to `pointerdown`, `mousedown`, `contextmenu` and `auxclick`
- **THEN** the listeners run and nothing is picked

#### Scenario: A click made by the page

- **WHEN** a script of the page calls `click()` on a button of the page
- **THEN** the listener of the button runs and nothing is picked

### Requirement: A frame is one part for the pointer

While `의견 남기기` is on, a frame of the page SHALL be outlined and picked with the pointer as one part, and the document inside it SHALL not get the click. A part that the page draws over a frame SHALL be outlined and picked in place of the frame.

#### Scenario: A click on a frame of another site

- **WHEN** the person clicks inside a frame that shows a page of another site with a button at that place
- **THEN** the box of the outline is that of the frame, the frame is picked, and the button gets no click

#### Scenario: A part over a frame

- **WHEN** the page draws a label over a frame and the person clicks the label
- **THEN** the box of the outline is that of the label, and the label is picked

### Requirement: Keys inside a frame stay with the frame

While the focus is inside a frame of the page, its keys SHALL go to the document inside the frame, and pebble SHALL act on none of them.

#### Scenario: A field inside a frame

- **WHEN** a field inside a frame has the focus while pebble is on, and the person types a letter, Enter and Escape
- **THEN** the field gets each of them, nothing is picked and pebble is on

### Requirement: The keyboard picks the part that it can focus

While `의견 남기기` is on, an element of the page that has the focus when pebble is turned on, or gets it later, SHALL be outlined. Enter, and Space where it would press the element, SHALL pick the outlined part in place of what the key does on the page.

#### Scenario: A link reached with Tab

- **WHEN** the person presses Tab until a link of the page has the focus, and then Enter
- **THEN** the link was outlined, it is picked, and the tab stays at its address

#### Scenario: A link that has the focus before

- **WHEN** a link of the page has the focus, and the person turns pebble on and presses Enter
- **THEN** the link was outlined, it is picked, and the tab stays at its address

#### Scenario: Space on a button

- **WHEN** a button of a form has the focus while pebble is on, and the person presses Space
- **THEN** the button is picked and the form is not sent

### Requirement: Escape goes back by one step

Escape SHALL do the first of these that holds: end the pick, close the list of `반영`, turn `의견 남기기` off. The page SHALL not get that Escape. When none holds, Escape SHALL reach the page and leave pebble on. An Escape that belongs to the composition of a letter, and one that a key held down repeats, SHALL do none of them.

#### Scenario: Escape while a tooltip stands

- **WHEN** the page listens to `keydown` and `keyup` at its document, and the person presses Escape while a tooltip stands and then moves the pointer over another part
- **THEN** the tooltip and the outline of the picked part are gone, the other part is outlined, and no listener ran

#### Scenario: Escape while nothing is picked

- **WHEN** the page listens to `keydown` and `keyup` at its document, and the person presses Escape while nothing is picked, and then Escape again
- **THEN** after the first the bar stands with `의견 남기기` off, nothing is outlined and no listener ran, and after the second the listeners ran and the bar stands

#### Scenario: Escape over an open dialog of the page

- **WHEN** the page shows a modal dialog that closes at Escape, and the person picks a part of it and presses Escape
- **THEN** the pick ends and the dialog stays open

#### Scenario: Escape while a letter is composed

- **WHEN** the person presses Escape while a Korean letter is being composed in a field of the page, and again while one is being composed in the field of the tooltip
- **THEN** `의견 남기기` is on after the first, and the tooltip stays after the second

#### Scenario: Escape held down

- **WHEN** a part is picked and the person holds Escape down until it repeats
- **THEN** the pick ends and `의견 남기기` stays on

#### Scenario: Escape with the list open

- **WHEN** the list of `반영` is open and a part is picked, and the person presses Escape three times
- **THEN** first the tooltip goes, then the list, and then `의견 남기기` is off

### Requirement: A hint says what to do

While `의견 남기기` is on, nothing is picked and pebble has nothing else to tell, the sentence `바꿀 곳을 눌러 주세요` SHALL stand as the hint over the bar of tools, whole in a window of 320 pixels too, and a screen reader SHALL be told it. While `의견 남기기` is off and pebble has nothing to tell, no hint SHALL stand. The hint SHALL take no pointer but on its buttons.

#### Scenario: Before and after a pick

- **WHEN** the person turns pebble on, then picks a part, and then ends the pick with Escape
- **THEN** the hint with that sentence is shown, then not shown, and then shown again, each time with the role `status`

#### Scenario: No tool in the hand

- **WHEN** the person turns pebble on and presses `의견 남기기`, and presses it again
- **THEN** no hint is shown after the first press, and the hint with that sentence after the second

#### Scenario: The place of the hint

- **WHEN** the hint is shown in a window of 1,000 and in one of 320 pixels
- **THEN** the whole hint and the bar are inside the window, the hint stands over the bar, and 16 pixels lie between the bar and the lower edge

#### Scenario: A part under the hint

- **WHEN** the person clicks a part of the page that lies under the hint
- **THEN** that part is picked

#### Scenario: The hint while the server works

- **WHEN** the server works on words of the tooltip, and the person presses Escape and then `화면 전체에 말하기`
- **THEN** the hint says that the server works, and the chat opens

#### Scenario: The pointer over the button of the hint

- **WHEN** the hint holds a button that covers a part, and the pointer moves over a part of the page and then over that button
- **THEN** the part is outlined first, and nothing is outlined while the pointer is over the button
