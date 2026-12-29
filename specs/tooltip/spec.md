# tooltip

## Purpose

At the picked part stands a tooltip, in which the person writes what to change in that part.

## Requirements

### Requirement: One tooltip stands at the picked part

When a part is picked while none was, one tooltip SHALL be shown with a field named `이 부분을 어떻게 바꿀까요?` and a button `보내기`, the field SHALL be empty and have the focus, and the outline of the picked part SHALL look different from that of the part under the pointer. A request of this tab whose end the person has not seen is the one exception: the tooltip then shows how that request stands.

#### Scenario: A part is picked

- **WHEN** the person picks a part, and then moves the pointer over another one
- **THEN** a dialog named by the label of its field is shown with the field and the button, a letter that is typed goes into the field, and the two outlines differ in their look

#### Scenario: A part is picked after a pick ended

- **WHEN** the person writes words into the tooltip, ends the pick with Escape and picks a part again
- **THEN** the field is empty

### Requirement: The words go along to the next part

When a part is picked while a tooltip stands, the same part again included, the tooltip SHALL go to that part with the words that its field holds, and no tooltip SHALL stay at the part before.

#### Scenario: Another part is picked while words stand in the field

- **WHEN** the person writes words into the tooltip and then clicks another part of the page
- **THEN** one tooltip is shown, it stands at the other part, and its field holds the words and has the focus

#### Scenario: The same part is picked again

- **WHEN** the person writes words into the tooltip and then clicks the picked part
- **THEN** the tooltip stands at the part, and its field holds the words and has the focus

#### Scenario: Another part is picked with the keyboard

- **WHEN** the person writes words into the tooltip, presses Tab until a link of the page has the focus, and then Enter
- **THEN** the tooltip stands at the link, and its field holds the words and has the focus

### Requirement: The focus goes back when the pick ends

When Escape ends the pick, the element of the page that had the focus before the tooltip took it SHALL have it again, and the page SHALL not scroll for it.

#### Scenario: A link was focused before the pick

- **WHEN** a link has the focus, the page is scrolled until the link is out of the window, and the person picks a part and presses Escape
- **THEN** the link has the focus and the page is scrolled as far as before

### Requirement: The tooltip stays at its part

The tooltip SHALL stand under the picked part, over it when there is no room under it, and at the edge of the window that is nearest to that place when there is room at neither. It SHALL keep to this when the page or a part of the page scrolls, when the window changes its size and when the page moves the part.

#### Scenario: Room under the part

- **WHEN** the person picks a part in the middle of the window
- **THEN** the tooltip stands under the part, 8 pixels from it, and begins at its left edge

#### Scenario: No room under the part

- **WHEN** the person picks a part at the lower edge of the window
- **THEN** the tooltip stands over the part, 8 pixels from it

#### Scenario: A part higher than the window

- **WHEN** the person picks a part that is higher than the window
- **THEN** the tooltip stands at the lower edge of the window

#### Scenario: The page scrolls

- **WHEN** the person picks a part inside an area of the page that scrolls by itself, and then scrolls that area and the page
- **THEN** the tooltip stands under the part, 8 pixels from it, after each

#### Scenario: The window changes its size

- **WHEN** a tooltip stands at a part that the page keeps in the middle of the window, and the window becomes smaller
- **THEN** the tooltip stands under the part at its new place, 8 pixels from it

#### Scenario: The page moves the part

- **WHEN** the page puts something in above the picked part
- **THEN** the tooltip stands under the part at its new place, 8 pixels from it

### Requirement: The tooltip outlives its part

When the page takes the picked part out or hides it, the tooltip SHALL stay where it stands, with its words, and the outline of the picked part SHALL go. When the same element is shown again, the outline and the tooltip SHALL be at it again.

#### Scenario: The page takes the part out

- **WHEN** the person wrote words into the tooltip and the page takes the picked part out
- **THEN** the tooltip stands where it stood with the words, and no part is outlined as picked

#### Scenario: The page hides the part and shows it again

- **WHEN** the person wrote words into the tooltip, the page sets `display: none` on the picked part, and then shows it at another place
- **THEN** the tooltip first stands where it stood with the words, and no part is outlined as picked, and then it stands at the part, which is outlined

### Requirement: The tooltip is inside the window

The whole tooltip SHALL be inside a window of 320 pixels in width or more, 8 pixels or more from each edge, wherever the picked part is. In a window that is lower than the tooltip needs, the tooltip SHALL be as high as there is room, and what does not fit SHALL be reached by scrolling inside it.

#### Scenario: A part that is scrolled out of the window

- **WHEN** the person picks a part and scrolls the page until the part is above the window, and then until it is below the window
- **THEN** the tooltip stands 8 pixels from the upper edge of the window, and then 8 pixels from its lower edge

#### Scenario: A part at the right edge

- **WHEN** the person picks a part at the right edge of the window
- **THEN** the tooltip stands 8 pixels from the right edge

#### Scenario: A window that becomes narrow and low

- **WHEN** a tooltip stands and the window becomes 320 pixels wide and 256 pixels high
- **THEN** the whole tooltip is inside the window, 8 pixels or more from each edge, and nothing of it has to be scrolled

#### Scenario: A window lower than the tooltip

- **WHEN** a tooltip stands, the window becomes 120 pixels high, and the person moves the focus to the button with Tab
- **THEN** the tooltip is 8 pixels from the upper and from the lower edge, and the whole button is seen

### Requirement: What is written in the tooltip stays away from the page

The page SHALL not get the keys, the texts and the presses that go to the tooltip, and SHALL not be told that the focus goes to the tooltip or comes from it. Listeners that the page put at its window, in the capturing phase, before pebble was turned on are the one exception.

#### Scenario: A page with a shortcut for a letter

- **WHEN** the page listens to `keydown`, `keyup`, `beforeinput`, `input`, `pointerdown`, `click` and `paste` at its document, and the person writes and pastes words into the field and presses the button
- **THEN** the field holds the words, and none of the listeners ran for them

#### Scenario: A page that keeps the focus in a box of its own

- **WHEN** the page gives the focus back to a box of its own each time an element outside of that box gets it, and the person picks a part and writes
- **THEN** the field holds the words

#### Scenario: A list that closes when its field loses the focus

- **WHEN** the page takes a list of suggestions out when its search field loses the focus, and the person picks an entry of that list
- **THEN** the list is still in the page, and the tooltip stands at the entry

### Requirement: Enter in the field begins a new line

Enter in the field of the tooltip SHALL begin a new line, and SHALL send nothing and pick nothing. An Enter that ends the composition of a letter SHALL send nothing and pick nothing either.

#### Scenario: Enter while the pointer rests on another part

- **WHEN** the person writes a word into the field while the pointer rests on another part, presses Enter and writes a second word
- **THEN** the field holds the two words on two lines, no sentence is shown, and the tooltip stands at the picked part

#### Scenario: Enter while a letter is composed

- **WHEN** the person presses Enter while a Korean letter is being composed in the field and the pointer rests on another part
- **THEN** no sentence is shown, and the tooltip stands at the picked part

### Requirement: pebble stands above the page

The tooltip, the outlines and the hint SHALL be drawn above everything that the page draws, and the tooltip SHALL be usable while the page shows a modal dialog or a popover.

#### Scenario: A part of a modal dialog

- **WHEN** the page opens a modal dialog after pebble was turned on, and the person picks a part of the dialog and writes
- **THEN** the outline and the tooltip are drawn above the dialog, and the field holds the words

#### Scenario: A popover that the page opened later

- **WHEN** the page opens a popover that fills the window after pebble was turned on, and the pointer moves over a part of the popover
- **THEN** the outline and the hint are drawn above the popover

#### Scenario: A popover that closes at a press outside of it

- **WHEN** the page shows a popover that the browser closes at a press outside of it, and the person picks a part of it and clicks into the field of the tooltip
- **THEN** the popover is still shown, and the tooltip stands at the part

### Requirement: The page cannot lose the tooltip

When the page takes the tooltip out or hides what it stands in, the tooltip SHALL be shown again, with the words that its field held and with the focus in the field.

#### Scenario: The page draws itself anew

- **WHEN** the person wrote words into the tooltip and the page takes out every element that its document holds beside the head and the body
- **THEN** the tooltip is shown with the words, and the field has the focus

#### Scenario: The dialog around the part closes

- **WHEN** the person wrote words into a tooltip at a part of a modal dialog and the page closes the dialog
- **THEN** the tooltip is shown with the words, and the field has the focus

### Requirement: pebble and the page keep their looks

The tooltip SHALL have the same look on every page, and the page SHALL keep its own look while pebble is on.

#### Scenario: A page with rules for every element

- **WHEN** a tooltip stands on a page whose style sheet gives every element another font, size of text, color, margin, visibility and display with `!important`
- **THEN** the sizes, the colors and the font of the tooltip are those that it has on a page without a style sheet

#### Scenario: A page that allows no styles

- **WHEN** a tooltip stands on a page whose content security policy allows no style and no script of another source
- **THEN** the sizes, the colors and the font of the tooltip are those that it has on a page without a policy

#### Scenario: The look of the page

- **WHEN** pebble is turned on and a part is picked
- **THEN** the box and the computed style of each element of the page are those of before

### Requirement: pebble follows the color mode of the person

The tooltip and the hint SHALL be light or dark as the person set their system, and their texts SHALL have a contrast of 4.5 to 1 or more in both.

#### Scenario: Light and dark

- **WHEN** the hint, and then a tooltip with a sentence, stands in the light mode and in the dark mode
- **THEN** the background of each is light in the first and dark in the second, and the hint, the label, the words, the sentence and the text of the button each have a contrast of 4.5 to 1 or more in both

### Requirement: The focus in the tooltip is seen

The field and the button SHALL each show with a line around them that they have the focus, with a contrast of 3 to 1 or more to the background of the tooltip.

#### Scenario: From the field to the button

- **WHEN** the person picks a part and presses Tab, in the light mode and in the dark mode
- **THEN** the line is around the field before the press and around the button after it, with that contrast

### Requirement: Sending tells that no server is there

While pebble has no server, sending words SHALL send nothing out of the browser, SHALL show the sentence `연결된 서버가 없어서 보내지 못했어요`, and SHALL keep the words in the field.

#### Scenario: Words are sent

- **WHEN** no server is connected, and the person writes words and presses `보내기`
- **THEN** the sentence is shown and has the role `status`, the field holds the words, and neither the page nor pebble made a request

### Requirement: Sending nothing asks for words

When the field is empty or holds only spaces and line breaks, sending SHALL show the sentence `바꿀 내용을 적어 주세요` with the role `status` and give the focus to the field.

#### Scenario: An empty field and a field of spaces

- **WHEN** the person presses `보내기` with an empty field, and then with a field that holds a space and a line break
- **THEN** that sentence is shown with the role `status` each time, and a letter that is typed goes into the field

### Requirement: The sentence of sending moves nothing

The sentence that sending shows SHALL change neither the place nor the size of the tooltip, of its field and of its button.

#### Scenario: The sentence comes

- **WHEN** a sentence is shown, in a window of 1,000 and in one of 320 pixels
- **THEN** the boxes of the tooltip, of the field and of the button are those of before

### Requirement: The sentence of sending goes when it no longer holds

The sentence that sending shows, and the text of the server with it, SHALL go when the words change, when another part is picked and when the pick ends, and the button SHALL then be `보내기`. While pebble waits for the server they SHALL stay.

#### Scenario: The words change

- **WHEN** a sentence is shown and the person types a letter
- **THEN** no sentence is shown

#### Scenario: Another part is picked

- **WHEN** a sentence is shown and the person picks another part
- **THEN** no sentence is shown

#### Scenario: Another part after a text of the server

- **WHEN** the server answered `changed` with a text, and in another tab `signed-out`, and the person picks another part
- **THEN** neither a sentence nor a text is shown, the button is `보내기`, and in the second tab the words go out for the other part

#### Scenario: A part is picked after the pick ended

- **WHEN** a sentence is shown and the person ends the pick with Escape and picks a part again
- **THEN** no sentence is shown

### Requirement: Each sentence of sending is seen whole

Each sentence that sending can show SHALL have room beside the button that it is shown with.

#### Scenario: Every sentence beside every button

- **WHEN** each sentence stands in its place beside each button
- **THEN** no letter of it is outside of its place, and the text of each button is inside the button
