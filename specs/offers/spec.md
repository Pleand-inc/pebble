# offers

## Purpose

An answer can hold more than words: an address at which the person sees what it tells of, and an offer, which is a step that the server takes only after the person pressed the button for it.

## Requirements

### Requirement: An answer leads to where it is seen

At an answer `said`, `changed`, `not-allowed` or `failed` with `see`, the tooltip and the chat SHALL show the host of that address and the button `새 탭에서 보기`. Its press SHALL open the address in a new tab right beside the tab of the page, and the page and the answer SHALL stay as they are. pebble SHALL not open the address without a press.

#### Scenario: A change that is seen at another address

- **WHEN** the server answers `changed` with `see` to words of the tooltip in the first of three tabs, whose chat is open, a second passes, and the person presses `새 탭에서 보기` with a double click in the tooltip, comes back, and presses it in the chat
- **THEN** both show the host of the address, no tab is opened before the first press, each press opens one tab with the address as the second one, and the page is the one of before with the answer in the tooltip and in the chat

#### Scenario: Each other answer with an address

- **WHEN** the server answers `said`, `not-allowed` and `failed`, each with `see`
- **THEN** the tooltip and the chat show the host and the button at each, beside the sentence and the buttons that the answer has without it

### Requirement: A change that is seen elsewhere is told as such

After the answer `changed` with `see` and without a draft the tooltip and the chat SHALL say `바꿨어요. 새 탭에서 보기를 누르면 보여요` without the button `새로고침`, also when the page is loaded again and when the tab shows another page.

#### Scenario: The page is loaded again after a change of a copy

- **WHEN** the server answers `changed` with `see` to words of the tooltip, the chat is open, and the person loads the page again and then opens another page of the site
- **THEN** the tooltip says that sentence with the button `보내기`, and the chat says it without `새로고침` at first, after the load and on the other page

#### Scenario: A change of a copy that ends beside another page

- **WHEN** the server works on words of the tooltip, the person opens another page of the site, the server answers `changed` with `see`, and the person turns pebble on there and picks a part
- **THEN** the tooltip says that sentence with the button `보내기`

### Requirement: pebble opens addresses of the web alone

pebble SHALL open an address that is whole, begins with `https:` or `http:` and has at most 2,000 characters. For any other value of `see` it SHALL show `서버가 알려 준 주소를 열 수 없어요` and no button for it, a change SHALL be told as `바꿨어요` without `새로고침`, and the rest of the answer SHALL be shown.

#### Scenario: The longest address

- **WHEN** the server answers with `see` of `http:` that has 2,000 characters, and the person presses `새 탭에서 보기`
- **THEN** a tab with the whole address is opened

#### Scenario: Addresses of other kinds

- **WHEN** the server answers `changed` with a text and an offer, and with `see` of `javascript:`, of `data:`, of `file:`, of `chrome:`, of a path alone, of no letter, of 2,001 characters, of a number and of `null`
- **THEN** the tooltip and the chat show the two sentences, the text and the offer each time, without `새 탭에서 보기` and without `새로고침`

### Requirement: An answer carries an offer

At an answer `said`, `changed`, `not-allowed` or `failed` with `offer`, the tooltip and the chat SHALL show, under what else the answer holds, a box with the heading `서버의 제안`, the text of the offer and under it a button with its label. At `working` and at `signed-out` pebble SHALL show neither an offer nor an address.

#### Scenario: An offer on each kind of answer

- **WHEN** the server answers `said`, `changed`, `not-allowed` and `failed`, each with a text, with `see` and with an offer whose text has two lines
- **THEN** the tooltip and the chat show at each the sentence and the text of the answer, then `새 탭에서 보기`, then the box with the heading, the two lines and the button

#### Scenario: Answers that do not end the request

- **WHEN** the server answers `working` and then `signed-out`, both with `see` and with an offer
- **THEN** the tooltip and the chat show the sentence of each, and neither `새 탭에서 보기` nor the box

### Requirement: The texts of an offer are characters, and are seen whole

The label and the text of an offer SHALL be shown as the characters that they hold. They SHALL make no element, no link and no request. The text SHALL be seen whole above the button, without a box that scrolls by itself.

#### Scenario: Markup in an offer

- **WHEN** the server answers with an offer whose text holds a tag of an image with an address and whose label is a tag
- **THEN** the characters are shown in the tooltip and in the chat, no element comes from them, and no request goes to the address

#### Scenario: The longest offer in a narrow window

- **WHEN** an offer has an `id` of 200 characters, a label of 20 Korean letters and a text of 300 letters without a space, once in a page of 320 pixels and once in a chat of 320 pixels, and the person presses it
- **THEN** the tooltip and the chat are as wide as before, each letter of the text is seen above the button and each of the label inside of it, the text has no scroll of its own, and the whole id arrives

### Requirement: An offer that does not fit is not shown

An offer SHALL hold an `id` of 1 to 200 characters, a `label` of 1 to 20 and a `text` of 1 to 300, each with a character that is seen. The label SHALL hold no line break and no character that is not seen. For any other value of `offer` pebble SHALL show `서버의 제안을 읽지 못했어요` and no button for it, and the rest of the answer SHALL be shown.

#### Scenario: Offers that do not fit

- **WHEN** the server answers `said` with a text and with `see`, and with an offer that is a word, that lacks each of the three, that holds each empty, of spaces, of a character of no width, one character too long and as a number, and whose label holds a line break, a character of no width and one that turns the direction of writing between letters
- **THEN** the tooltip and the chat show the text of the answer, `새 탭에서 보기` and that sentence each time, and neither the box nor a button of the offer

### Requirement: The button of an offer is told from a button of pebble

The button of an offer SHALL stand in the box with the heading `서버의 제안` alone, SHALL look different from each button of pebble, and SHALL have the name `서버의 제안: ` with its label for a screen reader.

#### Scenario: An offer with the label of a button of pebble

- **WHEN** the server answers with `see` and an offer with the label `보내기`, beside requests of the chat that show `새로고침`, `다시 보내기`, `로그인` and `그만 기다리기`
- **THEN** the button stands in the box with that heading in the tooltip and in the chat, its name is `서버의 제안: 보내기`, its border is of another kind than that of each other button there, and the button `보내기` of pebble sends the words

### Requirement: A press sends the offer that was pressed

A press of the button SHALL send one new request with `accepts`, which holds the `id` of the offer, with the conversation and the page of the request whose answer holds the offer, and without words and without a part. Its answer SHALL be shown as the answer of any request. In the chat the request SHALL stand at the end of the conversation with `누른 버튼: ` and the label in the place of words, also when it was pressed in the tooltip.

#### Scenario: A press in the tooltip

- **WHEN** the chat is open, the server answers words of the tooltip with an offer, the person presses it in the tooltip, and the server answers `working` and then `changed`
- **THEN** the server gets a second request with an id of its own, the conversation and the page of the first, `accepts`, and no other field, the tooltip shows that it is sent, that the server works with `그만 기다리기`, and the end with `새로고침`, and the chat shows `누른 버튼: ` and the label over the same end

#### Scenario: A press in the chat

- **WHEN** the server answers words of the chat with an offer, the person presses it, and the server answers `said` with another offer, which the person presses too
- **THEN** the conversation holds the words and under them, one after the other, two requests that begin with `누른 버튼: ` and the label, each with its answer, and the server got the two ids in that order, each with the conversation and the page of the words and with no other field than a press has

### Requirement: A press leaves the words in the field

When the field of the tooltip holds words at the press, they SHALL stay until the request of the press ended with `said` or `changed`, and SHALL then go. A press in the chat SHALL leave the words in the field of the chat.

#### Scenario: An offer after words that could not be done

- **WHEN** the server answers `failed` with an offer to words of the tooltip, the person presses it, the server answers `failed` with an offer again, the person presses that, and the server answers `changed`, and in another tab `said` to the first press
- **THEN** the words stand in the field until the last answer of each tab, and the field is empty after it

#### Scenario: A press beside words that are being written

- **WHEN** words stand in the field of the chat, and the person presses an offer in the chat and gets the answer
- **THEN** the words stand in the field

### Requirement: A press begins on a button that stands still and is seen

A press SHALL count only when the button stood at one place of the window for half a second before the pointer or the key went down on it, and nothing covered the box of the offer in that time. Any other press SHALL send nothing and SHALL show `버튼이 움직였거나 가려져 있어서 보내지 않았어요. 다시 눌러 주세요` in the box, which goes at the next press that counts.

#### Scenario: The answer arrives under the pointer

- **WHEN** the person presses the place of the tooltip and of the chat at which the button of an offer appears, less than half a second after it appeared
- **THEN** nothing is sent, that sentence is shown in the box, and a press a second later sends the offer once and shows the sentence no more

#### Scenario: The page moves the tooltip

- **WHEN** the page moves the picked part without a pause, and the person presses the button of the offer with the pointer and with Enter, and presses it again after the page stopped for a second
- **THEN** the first two presses send nothing and show that sentence, and the last sends the offer

#### Scenario: The page covers the tooltip

- **WHEN** the page covers the tooltip, and in another tab the text of the offer alone, with a popover of its own that lets each press through, and the person presses at the place of the button, and presses again a second after the page took that popover away
- **THEN** the first press sends nothing and shows that sentence in each, and the second sends the offer

### Requirement: A key that went down elsewhere presses no offer

A key SHALL press the button of an offer only when it went down while the button had the focus. An answer SHALL give the focus to no button.

#### Scenario: A key held down from the field to the button

- **WHEN** the person holds Enter down in the field while pebble waits, an answer with an offer comes, and the person moves the focus to the button of the offer and lets the key go there, and does the same with the space bar, in the tooltip and in the chat
- **THEN** the field has the focus until the person moves it, nothing is sent, and Enter and the space bar that go down on the button send the offer

### Requirement: Two presses send one request

A double click and two presses of a key one right after the other on the button of an offer SHALL send one request. The second press of a double click SHALL do nothing at all, on the page either, and SHALL not count when the first did not count.

#### Scenario: A double press of an offer

- **WHEN** the person presses an offer with a double click in the tooltip, another with two presses of Enter there, and does the same in the chat
- **THEN** the server got one request for each offer, pebble goes on waiting for the answer, the part that was picked is picked still, and the page was told of no press

#### Scenario: The second press of a double click alone

- **WHEN** the second press of a double click falls on the button of an offer that stood for a second, in the tooltip and in the chat
- **THEN** nothing is sent

### Requirement: Nothing but the press of the person sends an offer

pebble SHALL send no offer for an event that a page makes, and SHALL not send a request with `accepts` a second time without a press. When the first sending got no answer because Chrome ended the worker of pebble, pebble SHALL say that the server was not reached.

#### Scenario: A page that presses for the person

- **WHEN** an offer stands in the tooltip, and a script of the page sends `pointerdown`, `mousedown`, `keydown`, `keyup`, `click` and `submit` to each element of its document at the place of the button
- **THEN** no request with `accepts` arrives

#### Scenario: The page is loaded again while a press is on its way

- **WHEN** the person presses an offer in the tooltip, loads the page again before the server answered, turns pebble on, and the server answers `changed`
- **THEN** the server got one request with `accepts`, and the end is shown at the next pick

#### Scenario: Chrome ends the worker while a press is on its way

- **WHEN** the person presses an offer in the tooltip with the chat open, Chrome ends the service worker of pebble before the server answered, and 5 seconds pass
- **THEN** the server got one request with `accepts`, and the tooltip and the chat say `서버에 닿지 못했어요. 잠시 뒤에 다시 눌러 주세요` with the box and the button of the offer

### Requirement: An offer is pressed once

At an answer whose offer was pressed, the box SHALL say `눌렀어요` in place of the button. When the tooltip still shows the button of an offer that was pressed in the chat, its press SHALL send nothing, and the tooltip SHALL say `채팅에서 이미 눌렀어요`. An offer of another answer SHALL be another offer, also with the same `id`.

#### Scenario: One offer in the tooltip and in the chat

- **WHEN** the chat is open and the server answers words of the tooltip with an offer, the person presses it in the chat and then in the tooltip, and with another such offer in the tooltip alone
- **THEN** the server got each offer once, the tooltip says the second sentence with the button `보내기` after the second press, and the chat shows `눌렀어요` in the box at each of the two answers

#### Scenario: One id at two answers

- **WHEN** the server makes an offer with the same `id` in two answers of the chat, and the person presses the first and then the second
- **THEN** the second has its button after the first press, and the server gets two requests with that id in `accepts` and with ids of their own

### Requirement: A press that did not arrive can be made again

When a request with `accepts` ended its sending with `signed-out`, without a server, without the access to it, without an answer or with one that cannot be read, the tooltip and the chat SHALL show the box of the offer with its button at that request, beside the button `로그인` or `서버 연결` where words would have it. Its press SHALL send the same request with the same id. The sentences that ask to send again SHALL ask to press again: `로그인한 뒤에 다시 눌러 주세요`, `서버를 연결한 뒤에 다시 눌러 주세요`, `서버에 닿지 못했어요. 잠시 뒤에 다시 눌러 주세요` and `서버의 답을 읽지 못했어요. 잠시 뒤에 다시 눌러 주세요`. No other button SHALL send that request.

#### Scenario: The person signs in after a press

- **WHEN** nobody is signed in, the person presses an offer in the tooltip, presses `로그인`, signs in in the new tab, comes back, waits two seconds, and presses the offer again, and does the same in the chat
- **THEN** the sentence for nobody signed in is shown with `로그인` and the box, then the one for after the sign-in, nothing is sent before the second press, and the second request equals the first

#### Scenario: A press without an answer that can be read

- **WHEN** the server drops the connection of a press, and answers the next with a page of HTML and the one after it with `said`, and the person presses the offer each time, in the tooltip and in the chat
- **THEN** the two sentences are shown with the box each time, the three requests are equal, the tooltip has the button `보내기` and the chat no `다시 보내기`, and the end is shown

#### Scenario: A press without the access to the server

- **WHEN** the server answered with an offer, the person takes the access of pebble back in Chrome, presses the offer, presses `서버 연결`, gives the access again in the options, comes back and presses the offer again, in the tooltip and in the chat
- **THEN** nothing is sent before the last press, `서버 접근이 꺼져 있어요` and then `서버를 연결한 뒤에 다시 눌러 주세요` are shown with the box, and the server gets the offer once from each

### Requirement: A press that ended is not made again

When a request with `accepts` ended with `not-allowed` or `failed`, or the person stopped waiting for it, or its server was changed while pebble waited, pebble SHALL show neither the button of that offer nor `다시 보내기` at it. After `failed` it SHALL say `처리하지 못했어요`.

#### Scenario: Presses that ended without a change

- **WHEN** the person presses an offer that the server answers with `failed`, one that it answers with `not-allowed`, one that it works on until the person presses `그만 기다리기`, and one that it works on until the person connects another server, in the chat and in the tooltip
- **THEN** the sentence of each is shown, that of `failed` without a request to send again, with neither a button of the offer nor `다시 보내기`, and the box at the answer that held the offer says `눌렀어요`

### Requirement: An offer goes to the server that made it

When another server is connected than the one that made the offer, its press SHALL send nothing and SHALL say `제안한 서버와 연결되어 있지 않아서 보내지 않았어요` with the button `서버 연결` and the box of the offer. Without a server it SHALL say `연결된 서버가 없어서 보내지 못했어요` in the same way.

#### Scenario: Another server before the press

- **WHEN** a server answered with an offer, the person clears the server and presses the offer, connects another server and presses it again, and connects the first one again and presses it a third time, in the chat and in the tooltip
- **THEN** the two sentences are shown one after the other with that button and the box, the second server gets nothing, and the first gets the offer once from each, after the third press

### Requirement: An offer stands in its conversation

A press SHALL send the offer also when other requests of the conversation were answered after it, when the tab shows a page of another site, and, from a tooltip that still shows it, when the person began a new conversation. The request SHALL then hold the conversation and the page of the answer, and the server SHALL be the one that says whether the offer still stands.

#### Scenario: Other requests and another site before the press

- **WHEN** a server answered words of the chat with an offer and further words with `changed`, the person opens a page of another site in the tab and presses the offer, and the server answers `failed` with a text
- **THEN** the server gets the offer with the page of the first words, and the chat shows the press with the sentence and the text under the further words

#### Scenario: A new conversation before the press

- **WHEN** a server answered words of the tooltip with an offer, the person presses `새 대화` in the chat and then the offer in the tooltip, and the server answers `said`
- **THEN** the server gets the offer with the conversation of the words, the tooltip shows the answer, and the chat stays empty

### Requirement: An offer goes from the tooltip with its answer

What an answer offers SHALL go from the tooltip when the words change, when the tooltip asks for words, when another part is picked and when the pick ends, and SHALL stay in the chat.

#### Scenario: New words, another part and Escape

- **WHEN** the server answers words of the tooltip with `see` and an offer, and the person types a letter, in another tab presses `보내기` with an empty field, in a third picks another part, and in a fourth presses Escape and picks a part
- **THEN** the tooltip shows neither the address nor the box in each, and the chat of each tab shows both, with their buttons

### Requirement: What an offer does is heard before its button

The heading and the text of an offer SHALL stand before its button in the order of reading, SHALL describe the button for a screen reader, and SHALL have the role `status` in the tooltip and stand in the conversation in the chat. The refusal of a press SHALL have the role `status`.

#### Scenario: An offer without a pointer

- **WHEN** the server answers with `see` and an offer, and the person moves the focus with Tab from the field of the tooltip, and from the conversation of the chat, to the button of the offer, and presses Enter
- **THEN** `새 탭에서 보기` has the focus before the button of the offer, the description of the latter is the heading and the text of the offer, the offer is sent, and the focus is afterwards in the field of the tooltip and on the conversation of the chat

#### Scenario: An offer and a refused press for a screen reader

- **WHEN** an offer stands in the tooltip and in the chat, and a press of it was refused in each
- **THEN** the tree of accessibility holds the heading and the text before the button, inside a `status` in the tooltip and inside the log `대화` in the chat, and the sentence of the refusal has the role `status` in both

### Requirement: The look of an offer holds in each mode

The texts and the buttons of what an answer offers SHALL have a contrast of 4.5 to 1 or more, and the line around a button that has the focus one of 3 to 1 or more, in the light mode and in the dark mode.

#### Scenario: An offer in the light and in the dark mode

- **WHEN** an answer with `see` and an offer whose press was refused, one whose offer was pressed, and one whose address and offer cannot be shown, stand in the tooltip and in the chat, in the light mode and in the dark mode, and the focus goes to each button
- **THEN** each text has that contrast to its background, and the line around the button with the focus is seen whole with that contrast
