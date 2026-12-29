# bar

## Purpose

At the lower edge of the page stands a bar with the tools of pebble, and over it the hint, which says how things stand.

## Requirements

### Requirement: The bar holds the tools

While pebble is on, a bar named `화면 도구` SHALL stand at the lower edge of the window with the buttons `의견 남기기` and `화면 전체에 말하기`. When the draft holds a change that is not on the site, it SHALL also hold `처음 화면 보기` and `되돌리기`, and `반영` with the count of these changes. When it holds none, but tells of a work of the server on the site, the bar SHALL hold `반영` without a count.

#### Scenario: A server without a draft

- **WHEN** no server is connected, and then one that answers the question for the draft with a page of HTML
- **THEN** the bar holds the first two buttons alone, and the hint says nothing of a fault

#### Scenario: A draft with changes

- **WHEN** the server answers words with a draft of two changes that are not on the site and one that is
- **THEN** the bar has that name, stands at the lower edge of the window, and holds the five buttons in this order, and `반영` with the count 2

#### Scenario: The last change goes on the site

- **WHEN** the draft holds a change with `merged` alone, and the newest work of the server with its steps
- **THEN** the bar holds the first two buttons and `반영` without a count

### Requirement: Each tool shows its name

The name of a button of the bar SHALL be seen while the pointer is over it and while it has the focus from the keyboard. It SHALL cover nothing of the hint, of the list and of a tooltip, and SHALL take no pointer.

#### Scenario: The names of the tools

- **WHEN** the pointer goes over each of the five buttons, and the person then goes through them with Tab, with the hint over the bar and then with the list alone over it
- **THEN** the name of that button alone is seen each time, inside a window of 320 pixels too, and stands under the hint and under the list

#### Scenario: A press at the name of a tool

- **WHEN** a link of the page lies under the place of the name of `의견 남기기`, and the person turns that tool off with Space and presses at a point of the name, which is still seen
- **THEN** the link opens, and the tool stays off

#### Scenario: A tooltip over the place of a name

- **WHEN** the tooltip of a part close over the bar holds written words and stands over the place of the name of `반영`, and the pointer goes over `반영` and then presses `보내기` at a point of that place
- **THEN** the tooltip is seen whole there while the pointer is over `반영`, and the press sends the words

### Requirement: The page is used as usual while no tool points

`의견 남기기` SHALL be on after the press that turns pebble on, and off after a load that left pebble on. Its press SHALL turn it on or off. While it is off, the page SHALL get each press and each key that is not for pebble, nothing SHALL be outlined under the pointer, and the draft SHALL stay. A tooltip that stands when it is turned off SHALL stay with its words.

#### Scenario: A link while the tool is off

- **WHEN** a draft is drawn, the person turns pebble on, presses `의견 남기기`, moves the pointer over a part, clicks a button on which the page listens to `pointerdown`, `mousedown` and `click`, presses Enter on a link to a place of the page, and presses `의견 남기기` again
- **THEN** nothing is outlined and the listeners ran while the tool was off, the page went to that place, the draft stood all the time, and after the last press the part under the pointer is outlined

#### Scenario: A frame while the tool is off

- **WHEN** the tool is off and the person clicks a button inside a frame
- **THEN** the button gets the click

#### Scenario: The tool is put away beside written words

- **WHEN** the person writes words in the tooltip and presses `의견 남기기`
- **THEN** the tooltip stands with the words, and a click on a button of the page reaches the button

#### Scenario: The tool after a load

- **WHEN** pebble has the access to the address, and the person loads the page again
- **THEN** `의견 남기기` is off, and a click on a link of the page opens it

### Requirement: The person sees the first page

The press of `처음 화면 보기` SHALL show the page without the draft and without pins, in that tab alone, and a second press SHALL draw the draft again. The press of another tool of the bar SHALL draw it again too, and then do what it does.

#### Scenario: Before and after

- **WHEN** a draft with each kind of state and a pin stands, and the person presses `처음 화면 보기`, waits until the page draws a part anew, and presses it again
- **THEN** the button is on and the page is the original, also in the new part, without a pin, while a second tab shows the draft, and after the second press the button is off and the draft and the pin are there

#### Scenario: Another tool on the first page

- **WHEN** the first page is shown, and the person presses `의견 남기기`, `화면 전체에 말하기`, `반영` and `되돌리기`, each after another press of `처음 화면 보기`
- **THEN** the draft is drawn after each press and `처음 화면 보기` is off, and the tool is off or on, the chat and the list are open, and the change is taken back

#### Scenario: A new change on the first page

- **WHEN** the first page is shown, and the server answers words of the chat with one more change
- **THEN** the page stays the original, and shows both changes after the next press of `처음 화면 보기`

### Requirement: The person takes the newest change back

The press of `되돌리기` SHALL ask the server to take back the newest change that is not on the site, and SHALL name that change. pebble SHALL draw the draft of the answer and say `되돌렸어요 · <the words of the change>`. When the answer still holds that change, pebble SHALL say `그 사이 새 변경이 생겨서 되돌리지 않았어요. 다시 누르면 새 변경을 되돌려요`. A second press while the first is on its way SHALL send nothing.

#### Scenario: Two changes, one after the other

- **WHEN** the draft holds two changes and a newer one that is on the site, and the person presses `되돌리기` with a double click, and presses it again after the answer
- **THEN** the server gets the id of the newer one of the two and then that of the other, the page shows the first change alone and then the original, the words of each are said, and the button goes after the second

#### Scenario: A change of another person in between

- **WHEN** the person presses `되돌리기`, and the answer holds the draft with that change and a newer one
- **THEN** the second sentence is said, and the page shows both changes

### Requirement: The person sees what is not on the site

The press of `반영` SHALL open a list with the count of the changes that are not on the site, and each of them, the newest first, with its words, the name of its part and who made it. When there is no offer, the list SHALL hold the sentence of the server that says why. A second press, `닫기` and Escape SHALL close the list, and `반영` SHALL then have the focus.

#### Scenario: Changes in the list

- **WHEN** the draft holds two changes that are not on the site, one of them without a name of a person, and one that is, with `whyNoOffer`, and the person opens the list
- **THEN** the list is a dialog named `반영` that shows `아직 반영하지 않은 변경 2개`, the two changes with the newest first, each with its words, the name of its part and the person where there is one, and the sentence of the server

#### Scenario: The list is closed

- **WHEN** the person opens the list and closes it with a second press of `반영`, with `닫기` and with Escape
- **THEN** the list is gone and `반영` has the focus each time

#### Scenario: A list longer than the window

- **WHEN** the list holds 40 changes in a window of 390 by 600 pixels
- **THEN** the list is inside the window and over the bar, its changes are scrolled in their own box with the keyboard too, and the offer under them is seen

### Requirement: The changes go on the site by the offer of the server

The list SHALL show the offer of the draft as an offer of an answer is shown, with its text and its button. Its press SHALL send a request that names the offer, with a conversation and the address of the page, by the rules that hold for the press of an offer of an answer. The list SHALL say how that request stands until the server ended it, and why when it was not done.

#### Scenario: The press of the offer

- **WHEN** the list shows an offer, the person presses its button as soon as it is shown and then with a double click, and the server answers `working` and then `changed` with a draft in which the changes are merged
- **THEN** the list held the text of the offer, the first press sent nothing and was told as such, the server gets one request with `accepts`, a conversation and the address of the page, and without words and a part, the list says that the server works, and then shows no change that waits

#### Scenario: A press that did not arrive

- **WHEN** the server drops the request of the press, and the person presses the button that is shown again
- **THEN** the list said that the server was not reached, and the second request equals the first

#### Scenario: A press that is not carried out

- **WHEN** the server answers the press with `not-allowed` and a text, with `failed`, with `signed-out`, with a page of HTML, and not within 20 seconds
- **THEN** the list says another sentence each time, with the text where there is one, and with `로그인` where nobody is signed in

### Requirement: The steps of the work on the site are seen

When the draft tells of a work of the server on the site, the list SHALL show its steps in their order, each with its text and how it stands, the text of the work, and its offer to go on or to turn it back.

#### Scenario: A work and its end

- **WHEN** the work stands at `working` with a step of each state, and the server then tells it as `done` with a text and an offer to turn it back, and the person presses that offer
- **THEN** the list shows the steps with `했어요`, `하는 중`, `기다리는 중` and `못 했어요`, then the text and the offer, and the server gets the press

#### Scenario: A work that stopped

- **WHEN** the draft tells the work as `stopped` with a text and an offer to go on, beside the offer of the draft
- **THEN** the list shows the text and both offers, and the press of the one to go on sends that one

### Requirement: pebble follows the work on the site

While a work of the server on the site goes on, pebble SHALL ask for the draft again 2 seconds after each answer, and 2 seconds after a question that got none, and SHALL show each new step without a press. The bar SHALL hold no `되돌리기` in that time.

#### Scenario: A work that goes on and ends

- **WHEN** the server tells a work as `working` twice, each time with another step done, drops the next question, and then tells the work as `done`
- **THEN** the list shows each step as it is told and then the end, the questions arrive 2 seconds or more and less than 10 seconds after the answer before, `되돌리기` is not in the bar until the end, and no question arrives after the end

#### Scenario: A page that is loaded while the work goes on

- **WHEN** pebble has the access to the address, the work goes on, and the person loads the page again and opens the list
- **THEN** the list shows the steps, and their end when the server tells it

### Requirement: The hint tells why something was not done

When the draft could not be asked for, or a press of `되돌리기` or `해결` was not carried out, the hint SHALL say why: that the server was not reached, that it did not answer in time, that its answer could not be read, that the access to it is off, that nobody is signed in, that the person may not do it, that the server could not do it, or that pebble was replaced. Where a press can help, the hint SHALL hold its button. The draft that was drawn SHALL stay.

#### Scenario: Each cause

- **WHEN** a draft is drawn, and `되돌리기` is pressed while nothing listens at the address of the server, while the server answers nothing for 20 seconds, while it answers with a page of HTML, after the access to it was taken back, while it answers `signed-out`, `not-allowed` with a text and `failed` with a text, and after the extension was removed
- **THEN** the hint says another sentence each time, with the text where there is one, and with `서버 연결`, `로그인` and `새로고침` where one of them helps, and the change is still drawn

#### Scenario: A talk that could not be settled

- **WHEN** the person presses `해결`, and the server answers `failed` with a text
- **THEN** the hint says that the server could not do it, with the text, and the tooltip and the pin stand

#### Scenario: The draft cannot be asked for at a load

- **WHEN** the server gave a draft before, and is not reached when the page is loaded again with pebble on
- **THEN** the draft of before is drawn, and the hint says that the server was not reached, with the button `다시 가져오기`, whose press draws the new draft when the server is there again

#### Scenario: The person signs in

- **WHEN** the question for the draft is answered with `signed-out`, and the person presses `로그인`, signs in and comes back to the page
- **THEN** the draft is drawn without another press

### Requirement: A page that belongs to no site of the server says so once

When the server answers the question for the draft with `said`, the hint SHALL show its text once for the address, and the bar SHALL hold the two tools of a server without a draft.

#### Scenario: A page of another site

- **WHEN** the server answers the question for the draft with `said`, and the person turns pebble off and on again
- **THEN** the hint shows the text the first time and not the second, and the bar holds the two buttons alone both times

### Requirement: The bar is usable in each window and mode

In a window of 320 pixels or more the whole bar, the hint and the list SHALL be inside the window, and each button of the bar SHALL be 44 pixels wide and high. They SHALL be light or dark as the person set their system, with a contrast of 4.5 to 1 or more for the texts and of 3 to 1 or more for the drawings of the buttons, in each state of a button.

#### Scenario: Light and dark in a narrow window

- **WHEN** the bar stands with its five buttons, one of them on, one under the pointer and one with the focus, with the hint over it and then with the list open, in windows of 1,000, 390 and 320 pixels, in the light mode and in the dark mode
- **THEN** each is inside the window, each button of the bar has that size, the ground of the bar and of the list is light in the first mode and dark in the second, and each text and each drawing has that contrast

### Requirement: The bar and the page keep their looks

A rule of the page and a change of the draft SHALL change nothing of the bar, the hint, the list and the pins, and these SHALL change nothing of the page.

#### Scenario: A page with rules for every element beside the bar

- **WHEN** the bar, the hint, the list and a pin stand on a page whose style sheet gives every element another font, size, color, margin and display with `!important`, and a draft sets the color of every element
- **THEN** their looks are those that they have on a page without a style sheet and without that draft, and the elements of the page have the looks of the sheet and of the draft

### Requirement: The keyboard alone uses the bar

The person SHALL be able to reach each button of the bar, of the hint, of the list and each pin with Tab, and to press it with Enter and with Space. The focus SHALL be seen on each. The page SHALL not get these keys.

#### Scenario: No pointer at the bar

- **WHEN** the page listens to `keydown`, `keyup` and `click` at its document, and the person goes with Tab to each button of the bar, to a pin, to a button of the hint, to the offer and to `닫기` of the list, and presses each with Enter, and in another tab each with Space
- **THEN** each does what it does for the pointer, an outline is around the one that has the focus, and none of the listeners ran for a press
