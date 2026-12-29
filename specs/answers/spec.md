# answers

## Purpose

What the person sees after words were sent, until the server ended the request.

## Requirements

### Requirement: An answer that did what was asked empties the field

After the answer `said` the tooltip SHALL say `서버가 답했어요`, and after `changed` without `see` and without a draft it SHALL say `바꿨어요. 새로고침하면 보여요`, each with the text of the server when it holds one. The sentence and the text SHALL have the role `status`. The field SHALL be empty and take new words.

#### Scenario: The server said something

- **WHEN** the server answers `said` with a text of two lines
- **THEN** the tooltip shows the sentence and the two lines, both with the role `status`, the field is empty, the button is `보내기`, and words that are written then go out as a new request

#### Scenario: The server changed the page

- **WHEN** the server answers `changed` with a text
- **THEN** the tooltip shows the sentence and the text, and the field is empty

### Requirement: The person loads the changed page again

After the answer `changed` without `see` and without a draft the button SHALL be `새로고침`, and its press SHALL load the page again. pebble SHALL not load the page without a press.

#### Scenario: A press on the button of a changed page

- **WHEN** the server answered `changed`, a second passes, and the person presses `새로고침`
- **THEN** the page is the one of before until the press, and is loaded again after it, with pebble off

#### Scenario: New words in place of the loading

- **WHEN** the server answered `changed` and the person writes new words
- **THEN** the button is `보내기`, and its press sends the words

### Requirement: A change of another page is told as such

When the answer `changed` without `see` and without a draft is shown on another page than the one that the request was about, the tooltip SHALL say `바꿨어요. 보낸 페이지를 열면 보여요` with the button `보내기`.

#### Scenario: The person went on to another page after a press

- **WHEN** the server works on an offer that the person pressed in the tooltip, the person opens another page in the tab, the server answers `changed`, and the person turns pebble on there and picks a part
- **THEN** the tooltip shows that sentence and the button `보내기`

#### Scenario: The person went on to another page

- **WHEN** the server works, the person opens another page in the tab, the server answers `changed`, and the person turns pebble on there and picks a part
- **THEN** the tooltip shows that sentence and the button `보내기`

### Requirement: An answer that did not do it keeps the words

After the answer `not-allowed` to words the tooltip SHALL say `이 변경을 할 권한이 없어요`, and after `failed` it SHALL say `처리하지 못했어요. 잠시 뒤에 다시 보내 주세요`, each with the text of the server when it holds one. The words SHALL stay in the field, and the button SHALL be `보내기`.

#### Scenario: The person may not do this

- **WHEN** the server answers `not-allowed`, once with a text and once without
- **THEN** the tooltip shows that sentence, the text where there is one, the words in the field, and the button `보내기`

#### Scenario: The server could not do it

- **WHEN** the server answers `failed`, once with a text and once without
- **THEN** the tooltip shows that sentence, the text where there is one, the words in the field, and the button `보내기`

### Requirement: A text of a server is shown as text

A text of a server SHALL be shown as the characters that it holds, with its line breaks. It SHALL make no element, no link and no request.

#### Scenario: A text that holds markup

- **WHEN** the server answers `said` with a text that holds a tag of an image with an address and a script, an address and a line break
- **THEN** the characters of the text are shown, no element comes from them, and no request goes to the address

### Requirement: A long text is read inside the tooltip

A text of a server SHALL stand under the button, and SHALL move neither the field nor the button inside the tooltip. A text that is higher than 160 pixels SHALL be scrolled in its own box, with the keyboard too.

#### Scenario: A text of 5,000 characters

- **WHEN** the server answers `said` with a text of 5,000 characters without a space, in a window of 320 pixels
- **THEN** the tooltip is inside the window, the field and the button have the places inside the tooltip that they had, the box of the text stands under the button and is 160 pixels high, and after Tab the text has the focus and the arrow key scrolls it

### Requirement: The tooltip shows that the work goes on

From the press of `보내기` until the server ended the request, the tooltip SHALL show that something goes on, with a bar that moves and the sentence `보내는 중이에요`, and `서버가 작업하는 중이에요` after the server answered `working`. The words SHALL stay in the field and not be changed. pebble SHALL ask the server again 2 seconds after each answer, and 2 seconds after a question that got none, until the server ends the request.

#### Scenario: A change that takes several questions

- **WHEN** the server lets the first answer wait, answers `working` to it and to two questions, and then `changed`
- **THEN** the tooltip shows the bar and the first sentence, then the bar and the second, each time with the words in the field that takes no letter, then the end without the bar, and the server got one sending and three questions about its id, each 2 seconds or more and less than 10 seconds after the answer before

#### Scenario: The person looks at the page while the server works

- **WHEN** the server works, and the person scrolls the page and picks another part
- **THEN** the page scrolls, the tooltip stands at the other part and shows that the server works, and the end is shown there

### Requirement: A second press does nothing

A press that belongs to the press before it, as the second of a double click and one that a key held down repeats, SHALL do nothing.

#### Scenario: A double click and a key held down

- **WHEN** the person sends words with a double click, and in another tab with Enter held down on the button
- **THEN** the server gets one request from each tab, and both tooltips show that the work goes on

#### Scenario: A double click on another button

- **WHEN** the person presses `그만 기다리기` with a double click, and `로그인` in another tab with a double click
- **THEN** the words are not sent again from the first tab, and one tab with the sign-in is opened from the second

### Requirement: The person can stop waiting

While pebble waits and asks nothing of the person, the button SHALL be `그만 기다리기`. Its press SHALL end the questions, SHALL say `더 기다리지 않아요. 서버는 계속할 수 있어요`, and SHALL leave the words in the field to be changed and sent.

#### Scenario: A server that never ends

- **WHEN** the server answers `working` each time, and the person presses `그만 기다리기`
- **THEN** that sentence is shown, no question arrives after it, and the words can be changed and go out as a new request

### Requirement: A closed tooltip loses no answer

With a server without a draft, when the pick ends while pebble waits, pebble SHALL go on asking, and the hint SHALL say `서버가 작업하는 중이에요`. When something came of the request that the person has not seen, an answer or that none came, the hint SHALL say `보낸 결과가 나왔어요. 아무 곳이나 누르면 보여요`, and the next pick SHALL show it as the tooltip would have shown it.

#### Scenario: Escape while the server works

- **WHEN** the server works, the person presses Escape, the server ends the request with `failed`, and the person picks a part
- **THEN** the hint says the first, then the second, and the tooltip then shows the end with the words in the field

#### Scenario: Escape before words that do not arrive

- **WHEN** the person sends words, presses Escape before the server answered, the server drops the connection, and the person picks a part
- **THEN** the hint says the second, and the tooltip then says that the server was not reached, with the words in the field

#### Scenario: A pick after the answer was seen

- **WHEN** the server answered `said` in the tooltip, the person presses Escape and picks a part
- **THEN** the hint is the usual one, and the tooltip is empty

### Requirement: A page that is loaded again loses no answer

The tooltip SHALL show a request that was sent from the tooltip of its tab until its end was shown there, and no longer. When pebble is turned on again in that tab, after a press of the action or after a load of a page, it SHALL go on with the request where it stands. The tooltip of another tab SHALL show nothing of it, and no tooltip SHALL show a request that was sent in the chat.

#### Scenario: The server ends while the page is loaded again

- **WHEN** the server works, the person loads the page again, the server makes the change, and the person turns pebble on again there and in another tab, and picks a part in each
- **THEN** the first tab shows the end, the other an empty tooltip, and the server got the words once

#### Scenario: pebble is turned off and on while the server works

- **WHEN** the server works, and the person turns pebble off and on again on the same page, and picks a part
- **THEN** no question arrives while pebble is off, and the tooltip shows the words and that the server works

#### Scenario: The page is loaded again after the end was shown

- **WHEN** the server answered `changed`, the person presses `새로고침`, turns pebble on and picks a part
- **THEN** the hint is the usual one, and the tooltip is empty

#### Scenario: The page is loaded again before the first answer

- **WHEN** the person sends words, loads the page again before the server answered, and turns pebble on
- **THEN** each sending that the server got has the same id, and the end is shown at the next pick

#### Scenario: Chrome ends the worker of the extension

- **WHEN** the server works, and Chrome ends the service worker of pebble
- **THEN** the questions go on, and the end is shown

#### Scenario: The server works for the chat

- **WHEN** the server works on words of the chat, and the person picks a part, writes and sends
- **THEN** the hint was the usual one, the tooltip was empty, and the words go out while the server works on the others

### Requirement: Nobody is signed in

After the answer `signed-out` the tooltip SHALL say `서버에 로그인되어 있지 않아요` with the button `로그인`. Its press SHALL open the address of the sign-in in a new tab right beside the tab of the page. When the answer was to words, they SHALL stay, the tooltip SHALL then say `로그인한 뒤에 다시 보내 주세요` with the button `보내기`, and its press SHALL send the same request. While pebble goes on asking, the press of `로그인` SHALL leave the sentence and the button as they are.

#### Scenario: The sign-in is opened while pebble goes on asking

- **WHEN** the server answered `working` and then `signed-out`, and the person presses `로그인` and comes back without a sign-in
- **THEN** the tooltip says the first sentence with the button `로그인`

#### Scenario: The person signs in and sends again

- **WHEN** nobody is signed in and the person sends words in the first of three tabs, presses `로그인`, signs in in the new tab, comes back and presses `보내기`
- **THEN** the first sentence is shown and after the press on `로그인` the second, the new tab is the second one, the server gets the same request a second time, now with the cookie of the person, and its answer is shown

#### Scenario: A sign-in at another origin

- **WHEN** the server answers `signed-out` with an address of another origin
- **THEN** the tooltip says that the answer could not be read, no button `로그인` is shown, and no tab is opened

### Requirement: The sign-in ends while the server works

When the server answers a question with `signed-out`, the tooltip SHALL show that with the button `로그인`, and SHALL go on asking, so that the end is shown after the sign-in without another press. The words SHALL be free to change, and a change SHALL end the questions.

#### Scenario: A session that ends in the middle

- **WHEN** the server answered `working`, answers the next questions with `signed-out` until the person signed in through the button, and then `changed`
- **THEN** the end is shown without a press of `보내기`, and the server got the words once

#### Scenario: The person does not sign in again

- **WHEN** the server answered `working` and then `signed-out`, and the person changes the words
- **THEN** no question arrives any more, no sentence is shown, and the button is `보내기`

### Requirement: Words that got no answer stay

When the server is not there, when no answer came within 20 seconds, and when the answer is outside the protocol, the words SHALL stay in the field and the button SHALL be `보내기`. For the first the tooltip SHALL say `서버에 닿지 못했어요. 잠시 뒤에 다시 보내 주세요`, for the second `서버가 제때 답하지 않았어요. 잠시 뒤에 다시 보내 주세요`, and for the third `서버의 답을 읽지 못했어요. 잠시 뒤에 다시 보내 주세요`.

#### Scenario: No server at the address

- **WHEN** nothing listens at the address that the person set, and the person sends words
- **THEN** the first sentence is shown with the button `보내기`, and the words stay

#### Scenario: A server that does not answer

- **WHEN** the server takes the request and answers nothing
- **THEN** the second sentence is shown after 20 seconds and not before, with the button `보내기`, and the words stay

#### Scenario: Answers outside the protocol

- **WHEN** the server answers with a page of HTML, with nothing, with a kind that the protocol does not hold, with `said` without a text, with a text of spaces, and with a text of 10,001 characters
- **THEN** the third sentence is shown each time with the button `보내기`, and the words stay

#### Scenario: An answer with more than the protocol holds

- **WHEN** the server answers `said` with the status 500 and with a field that the protocol does not hold
- **THEN** the text is shown

### Requirement: A server that is away for a while ends no work

When a question gets no answer or one that cannot be read, the tooltip SHALL say `답을 받지 못했어요. 계속 확인하고 있어요`, and pebble SHALL go on asking.

#### Scenario: A question that fails

- **WHEN** the server answered `working`, drops the next question, answers one with a page of HTML, and then `changed`
- **THEN** the sentence is shown in between, and then the end

### Requirement: The tooltip leads to the options

Without a server, and when Chrome no longer gives pebble the access to it, sending SHALL send nothing and SHALL keep the words. The button SHALL be `서버 연결`, and its press SHALL open the options. After the press the tooltip SHALL say `서버를 연결한 뒤에 다시 보내 주세요` with the button `보내기`. While pebble goes on asking, the press SHALL leave the sentence and the button as they are.

#### Scenario: A server is connected after the words were written

- **WHEN** the person sends words without a server, presses `서버 연결`, connects one in the options, comes back and presses `보내기`
- **THEN** that sentence is shown after the press on `서버 연결`, and the words arrive at the server

#### Scenario: The access was taken back

- **WHEN** a server is connected, the person takes the access of pebble back in Chrome, and sends words
- **THEN** the tooltip says `서버 접근이 꺼져 있어요` with that button, nothing is sent, and the words stay

#### Scenario: The access is taken back while the server works

- **WHEN** the server works, the person takes the access of pebble back in Chrome, and gives it again in the options
- **THEN** the tooltip says `서버 접근이 꺼져 있어요` with that button before and after its press and nothing is asked, and then the end is shown without another press in the tooltip

### Requirement: A request ends with its server

When the person changes or clears the server while pebble waits, pebble SHALL ask no server about that request, and the tooltip SHALL say `보낸 서버와 연결이 끊겨서 더 확인하지 못해요`, with the words in the field.

#### Scenario: Another server while the first works

- **WHEN** the server works, and the person connects another one
- **THEN** that sentence is shown, the words stay, and neither server gets a question after it

#### Scenario: No server any more while it works

- **WHEN** the server works, and the person presses `연결 해제`
- **THEN** that sentence is shown, the words stay, and the server gets no question after it

### Requirement: A pebble that was replaced says so

When the extension was updated, loaded again or removed while pebble was on in a page, sending and waiting SHALL say `pebble이 바뀌었어요. 페이지를 새로고침해 주세요` with the button `새로고침`, and the words SHALL stay until it is pressed.

#### Scenario: The extension is removed while a tooltip stands

- **WHEN** the person writes words, the extension is removed, and the person presses `보내기` and then `새로고침`
- **THEN** that sentence is shown with the words in the field, and the page is loaded again after the second press

#### Scenario: The extension is removed while the server works

- **WHEN** the server works and the extension is removed
- **THEN** that sentence is shown with the words in the field and without the bar

### Requirement: A change that is drawn needs no load

After the answer `changed` with a draft, the tooltip and the chat SHALL say `바꿨어요` with the text of the server when it holds one, and without the button `새로고침`, on each page. This SHALL hold too when pebble cannot read the draft. The field of the tooltip SHALL be empty. They SHALL show an address in `see` only when it is not that of the page of the request.

#### Scenario: A draft with the answer

- **WHEN** the server answers words of the tooltip with `changed`, a text, a draft and the address of the page in `see`, and words of the chat with another address in `see`, and the person then opens another page of the site in the tab
- **THEN** the tooltip and the chat show the sentence and the text of the first without a button to load the page and without an address, the field of the tooltip is empty, the chat shows the second with the button `새 탭에서 보기`, and it says the same on the other page

### Requirement: A draft that cannot be read hides no answer

When the draft of an answer is outside the protocol, pebble SHALL show the rest of the answer, SHALL leave the draft that it drew, and SHALL say `서버가 보낸 변경을 읽지 못했어요` in the hint.

#### Scenario: A draft of another shape

- **WHEN** a draft is drawn, and the server answers `said` and then `changed`, each with a text and with a draft whose list of changes is a text
- **THEN** the tooltip shows the text each time, the second time with `바꿨어요` and without `새로고침`, the hint says that sentence, and the draft of before is drawn
