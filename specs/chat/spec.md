# chat

## Purpose

Beside the page stands a chat, in which the person talks with the server about the page as a whole.

## Requirements

### Requirement: The person opens a chat beside the page

The press of `화면 전체에 말하기`, which the bar of pebble holds, SHALL open a chat for that tab beside the page, with the heading `채팅`, a field named `이 페이지를 어떻게 바꿀까요?` that has the focus, and a button `보내기`. It SHALL cover nothing of the page, and the page SHALL not get the press. The chat SHALL be seen in no other tab. A press while the chat is open SHALL leave it as it is.

#### Scenario: The button of the hint

- **WHEN** pebble is on in one of two tabs, whose page listens to `pointerdown`, `focusin` and `click`, and the person presses `화면 전체에 말하기` there and then goes to the other tab
- **THEN** the chat with that heading, field and button is seen in the first tab and not in the second, the window of the page became narrower by the width of the chat, a letter that is typed goes into the field, nothing is picked, and none of the listeners ran

#### Scenario: The button is pressed again

- **WHEN** words stand in the field of an open chat, and the person presses `화면 전체에 말하기` again
- **THEN** the chat is open with its words

### Requirement: The keyboard alone does everything in the chat

The person SHALL be able to open the chat, write, send, read the conversation and press each of its buttons with the keyboard. When a button goes away at its press, the conversation SHALL get the focus.

#### Scenario: No pointer

- **WHEN** the person presses Tab until `채팅 열기` has the focus, presses Enter, writes words, presses Tab and Enter, and gets an answer that is longer than the window
- **THEN** the chat was opened, the words were sent, and with Shift and Tab the focus comes to the conversation, which the arrow key scrolls

#### Scenario: Each button without a pointer

- **WHEN** the person moves the focus with Tab to `그만 기다리기`, `다시 보내기`, `로그인`, `서버 연결`, `새로고침`, `새 답 보기` and `새 대화`, each where it stands, and presses Enter
- **THEN** each does what it does for the pointer, and the focus is afterwards on the button when it still stands, in the field after `새 대화`, and on the conversation else

### Requirement: The chat stays while the page changes

When the page is loaded again, when another page is opened in the tab and when pebble is turned off, the chat SHALL stay with what was said, with the words in its field and with the work that goes on.

#### Scenario: The page is loaded again beside a chat

- **WHEN** the server answered one request of the chat and works on another, words stand in the field, and the person loads the page again
- **THEN** the first request with its answer, the second and the words in the field are there, and the end of the second is shown when the server ends it

#### Scenario: A page of another site beside a chat

- **WHEN** the server answered one request of the chat and works on another, words stand in the field, and the person opens a page of another site in the tab
- **THEN** the first request with its answer, the second and the words in the field are there, and the end of the second is shown when the server ends it

#### Scenario: pebble is turned off beside a chat

- **WHEN** the server works on a request of the chat, and the person turns pebble off, writes other words in the chat and sends them
- **THEN** the chat shows both requests, and their ends when the server ends them

### Requirement: A chat that was closed is found as it was

When the person closes the chat and opens it again in that tab, it SHALL show what was said, the words that stood in its field, and how each request stands now.

#### Scenario: The chat is closed while the server works

- **WHEN** the server works on a request, words stand in the field, the person closes the chat, the server makes the change, and the person opens the chat again
- **THEN** the request with its end and the words in the field are shown, and the server got the request once

### Requirement: A conversation belongs to its tab

Each tab SHALL have a conversation of its own, and the chat of a tab SHALL show that of no other. It SHALL end when the tab is closed and when the browser ends.

#### Scenario: Two tabs

- **WHEN** the person opens a chat in each of two tabs and sends other words in each, and closes the first tab while the server works
- **THEN** each chat shows its own words alone, no question about the request of the first tab arrives after that, and pebble keeps nothing of the first tab

#### Scenario: What outlives the browser

- **WHEN** a request was answered in the chat with a draft, words stand in its field, and the person was asked for the access to the address
- **THEN** what pebble keeps beyond the end of the browser is the address of the server and the addresses at which it asked, and nothing else

### Requirement: Words that are sent stand in the conversation

The press of `보내기` SHALL put the words at the end of the conversation, SHALL empty the field and SHALL give it the focus. The field SHALL take new words while the server works, and they SHALL go out when the person sends them. The answer to each request SHALL stand under its words.

#### Scenario: Words while the server works

- **WHEN** the person sends words, writes other words and sends them while the server works on the first, and the server ends the second request and then the first
- **THEN** after each sending the field is empty and has the focus, both words stand in the order in which they were sent, and each end stands under the words that it is about

### Requirement: What was sent from the tooltip stands in the conversation

A request that is sent from the tooltip SHALL stand in the conversation of its tab, also when it was sent before the chat was opened, with `고른 부분` and the text of the part, on one line, over its words. The chat SHALL show how it stands, also while pebble is off in the page. A request that the tooltip sends again SHALL stand there once.

#### Scenario: A part, and then the page

- **WHEN** the person sends words about a part with a text from the tooltip and gets the answer, opens the chat, sends words there, and then sends words about an image from the tooltip
- **THEN** the chat shows the three words with their answers in that order, the first with `고른 부분: ` and the text of the part over them, the second without a part, and the third with `고른 부분`

#### Scenario: A part with a long text

- **WHEN** the person sends words from the tooltip about a part whose text has 500 characters on three lines
- **THEN** what the chat shows of the part is one line high and as wide as the words can be

#### Scenario: The page is loaded again while the server works for the tooltip

- **WHEN** the server works on words of the tooltip, the chat is open, the person loads the page again, and the server ends the request
- **THEN** the chat shows the end, and the server got the words once

#### Scenario: The tooltip sends the same request again

- **WHEN** nothing that can be read answers words of the tooltip, and the person presses `보내기` there again and gets an answer
- **THEN** the words stand once in the chat, with the answer

### Requirement: The person begins a new conversation

The press of `새 대화` SHALL leave the chat without words and answers, SHALL leave the words in the field and give it the focus, and SHALL end the questions about the requests of the chat. A request of the tooltip whose end the tooltip did not show SHALL still be shown there.

#### Scenario: A new conversation

- **WHEN** the server answered one request of the chat and works on another, words stand in the field, and the person presses `새 대화`
- **THEN** the chat holds no words and no answer, the field holds its words and has the focus, no question arrives any more, and nothing of before is shown when the chat is closed and opened again

#### Scenario: A new conversation while the tooltip waits

- **WHEN** the server works on words of the tooltip, the person presses `새 대화`, and the server ends the request
- **THEN** the tooltip shows the end, and the chat stays empty

### Requirement: Words about a page that pebble cannot see are not sent

When Chrome does not tell pebble the address of the page, as after the person went on to another site and on a page that Chrome opens to no extension, sending in the chat SHALL send nothing, SHALL keep the words in the field, and SHALL say `이 페이지의 주소를 알 수 없어요. 주소창 옆의 pebble을 누르고 다시 보내 주세요` with the role `status`.

#### Scenario: Words on a page of another site

- **WHEN** a chat is open, the person opens a page of another site in the tab, sends words, presses the action of pebble, and sends again
- **THEN** that sentence is shown with that role after the first sending and the words stay in the field, and after the second the server gets the words once, with the address of the new page

#### Scenario: Words on a page of the browser itself

- **WHEN** a chat is open, the person opens a page of `chrome://` in the tab, and sends words
- **THEN** that sentence is shown, the words stay in the field, and nothing is sent

### Requirement: Sending nothing in the chat asks for words

When the field of the chat is empty or holds only spaces and line breaks, sending SHALL show `바꿀 내용을 적어 주세요` with the role `status`, SHALL send nothing and SHALL give the focus to the field. The sentence SHALL go when the words change.

#### Scenario: An empty field and a field of spaces in the chat

- **WHEN** the person presses `보내기` with an empty field, then with a space and a line break in it, and then types a letter
- **THEN** that sentence is shown with that role after each press and the field has the focus, nothing is sent, and no sentence is shown after the letter

### Requirement: The chat says how each request stands

Under the words of each request the chat SHALL show the sentence that the tooltip shows for the same state, and the text of the server when the answer holds one. While pebble waits for the server, a bar SHALL move there. For `said` the sentence SHALL be there for a screen reader alone, because the text of the server says it.

#### Scenario: Each kind of answer in the chat

- **WHEN** the server lets a request of the chat wait, answers `working`, drops a question, and then ends it, and further requests are answered with `said`, `changed`, `not-allowed` and `failed`, each with a text, with a page of HTML, and by a connection that is dropped
- **THEN** the chat shows the sentences and the bar of the first request one after the other, and then under each words the sentence of the tooltip for that kind, and the text where there is one, without a bar, and the sentence of `said` takes no room

#### Scenario: Markup in the chat

- **WHEN** the server answers `said` with a text that holds a tag of an image with an address and a script, an address and a line break
- **THEN** the characters of the text are shown with the line break, no element comes from them, and no request goes to the address

### Requirement: The person can stop waiting in the chat

While pebble waits for the end of a request, the chat SHALL show the button `그만 기다리기` at it. Its press SHALL end the questions about that request, and SHALL show the sentence of the tooltip for it, in the tooltip too when the words came from there.

#### Scenario: A request that never ends

- **WHEN** the server works on two requests of the chat and on one of the tooltip, and the person presses `그만 기다리기` in the chat at the first and at that of the tooltip
- **THEN** both say `더 기다리지 않아요. 서버는 계속할 수 있어요`, the tooltip says it with the words in its field, and questions arrive about the second alone

### Requirement: Words that did not do it can go out again

At words that did not go out, that got no answer that could be read, that were not done or that the person no longer waits for, the chat SHALL show the button `다시 보내기`. While the request did not end, its press SHALL send the same request with the same id. When it ended, through an answer or through `그만 기다리기`, its press SHALL send the words about the same page, and the same part when there is one, as a new request at the end of the conversation.

#### Scenario: The same request again

- **WHEN** nothing that can be read answers a request of the chat, the person presses `다시 보내기`, and the server answers `said`
- **THEN** the two requests that the server got are equal, and the words stand once in the conversation, with the answer

#### Scenario: Words again after an end

- **WHEN** the server answers `failed` to words of the chat and `not-allowed` to words of the tooltip, the person opens another page of the site and presses `다시 보내기` at each
- **THEN** the words stand a second time each, at the end of the conversation, and the new requests have ids of their own, and the page and the part of those before

#### Scenario: Words again after the person stopped waiting

- **WHEN** the server works on words of the tooltip, and the person presses `그만 기다리기` and then `다시 보내기` in the chat
- **THEN** the server gets a second request with an id of its own, and the tooltip goes on saying that pebble no longer waits for the first

### Requirement: The person loads the changed page from the chat

At a request with the answer `changed` without `see` and without a draft the chat SHALL show the button `새로고침`, whose press SHALL load the page again. When the page that the request was about was loaded after the answer, the chat SHALL say `바꿨어요` without the button. While the tab shows another page, it SHALL say `바꿨어요. 보낸 페이지를 열면 보여요` without the button.

#### Scenario: The page is loaded from the chat

- **WHEN** the server answered `changed`, a second passes, and the person presses `새로고침` in the chat
- **THEN** the page is the one of before until the press and is loaded again after it, and the chat then says `바꿨어요` without the button

#### Scenario: A change that is told beside another page

- **WHEN** the server answered `changed`, and the person opens another page of the site, and then the page that the words were about
- **THEN** the chat says the second sentence without the button on the other page, and `바꿨어요` after the return

### Requirement: The person signs in from the chat

At words that end their sending with `signed-out` the chat SHALL show the buttons `로그인` and `다시 보내기`. The press of the first SHALL open the address of the sign-in in a new tab right beside the tab of the page, and the chat SHALL then say `로그인한 뒤에 다시 보내 주세요`. The press of the second SHALL send the same request.

#### Scenario: The person signs in and sends again from the chat

- **WHEN** nobody is signed in and the person sends words in the chat of the first of three tabs, presses `로그인`, signs in in the new tab, comes back and presses `다시 보내기`
- **THEN** the new tab was the second one, that sentence is shown after the press, the server gets the same request a second time, now with the cookie of the person, and its answer is shown

### Requirement: The sign-in ends while the chat waits

When the server answers a question about a request of the chat with `signed-out`, the chat SHALL show `로그인` beside `그만 기다리기` and SHALL go on asking, so that the end is shown after the sign-in without another press in the chat. The press of `로그인` SHALL leave the sentence as it is.

#### Scenario: A session that ends while the chat waits

- **WHEN** the server answered `working` to words of the chat, answers the next questions with `signed-out` until the person signed in through the button, and then `changed`
- **THEN** the chat says `서버에 로그인되어 있지 않아요` with the two buttons before and after the press on `로그인`, and then the end, and the server got the words once

### Requirement: The chat leads to the options

At words that did not go out for want of a server or of the access to it, the chat SHALL show the buttons `서버 연결` and `다시 보내기`. The press of the first SHALL open the options, and the chat SHALL then say `서버를 연결한 뒤에 다시 보내 주세요`. When the access goes while pebble waits for the end of a request, the chat SHALL show `서버 연결` beside `그만 기다리기`, SHALL ask nothing until the access is there again, and SHALL then go on.

#### Scenario: A server is connected after the words were sent

- **WHEN** the person sends words in the chat without a server, presses `서버 연결`, connects one in the options, comes back and presses `다시 보내기`
- **THEN** the chat said `연결된 서버가 없어서 보내지 못했어요` before the press and that sentence after it, the options were opened, and the words arrive at the server

#### Scenario: The options are opened another way

- **WHEN** the access to the server was taken back in Chrome, the person sends words in the chat, connects the server in options that they opened from the menu of Chrome, and presses `다시 보내기`
- **THEN** the chat said `서버 접근이 꺼져 있어요` with those two buttons, and the words arrive at the server

#### Scenario: The access is taken back while the chat waits

- **WHEN** the server works on a request of the chat, the person takes the access of pebble back in Chrome, and gives it again in the options
- **THEN** the chat says `서버 접근이 꺼져 있어요` with the two buttons and nothing is asked, and then the end is shown without another press in the chat

### Requirement: A request of the chat ends with its server

When the person changes or clears the server while pebble waits for a request of the chat, pebble SHALL ask no server about it, and the chat SHALL say `보낸 서버와 연결이 끊겨서 더 확인하지 못해요` with the button `다시 보내기`.

#### Scenario: Another server and no server while the chat waits

- **WHEN** the server works on a request of the chat and the person connects another server, and when that one works on a request and the person presses `연결 해제`
- **THEN** the chat says that sentence with that button at each, and neither server gets a question after it

### Requirement: One answer serves the tooltip and the chat

pebble SHALL ask about a request 2 seconds after each answer to it, and no more often when both the tooltip and the chat show it. It SHALL ask nothing while the chat is closed and pebble is off in the page.

#### Scenario: The tooltip and the chat wait for one request

- **WHEN** the chat is open and the server works on words of the tooltip for three questions, and then ends the request
- **THEN** the server got one sending and four questions, each 2 seconds or more and less than 10 seconds after the answer before, and both show the end

#### Scenario: Nobody looks

- **WHEN** the server works on a request of the chat, and the person closes the chat and turns pebble off
- **THEN** no question arrives

#### Scenario: Chrome ends the worker beside a chat

- **WHEN** the server works on words of the chat, and Chrome ends the service worker of pebble
- **THEN** the questions go on, and the end is shown

### Requirement: Enter in the field of the chat begins a new line

Enter in the field of the chat SHALL begin a new line, as in the tooltip, and SHALL send nothing, also when it ends the composition of a letter.

#### Scenario: Enter in the chat

- **WHEN** the person writes a word into the field of the chat, presses Enter, writes a second word, and presses Enter while a Korean letter is being composed
- **THEN** the field holds the words on two lines, and nothing was sent

### Requirement: A second press in the chat does nothing

A press in the chat that belongs to the press before it, as the second of a double click and one that a key held down repeats, SHALL do nothing.

#### Scenario: A double click and a key held down in the chat

- **WHEN** the person sends words with a double click on `보내기`, sends other words with Enter held down on it, presses `그만 기다리기` with a double click, and `로그인` with a double click
- **THEN** the server got one request for each words, the field is empty, the stopped request was not sent again, and one tab with the sign-in was opened

### Requirement: The newest answer is seen

A conversation that is higher than its room SHALL scroll, and the field SHALL stay in the window. When the chat is opened, when the person sends words and when an answer comes, the chat SHALL scroll to the newest words or to the answer, to the first line of an answer that is higher than the room.

#### Scenario: A long conversation

- **WHEN** the person sends words until the conversation is higher than its room, and the last answer is a text of 5,000 characters
- **THEN** the last words are seen after each sending, the first line of the last answer is seen, and the field and the button `보내기` stand where they stood

#### Scenario: A long conversation is opened again

- **WHEN** a conversation is higher than its room, and the person closes the chat and opens it again
- **THEN** the last answer is seen

### Requirement: An answer does not take the person away from what they read

When the person scrolled away from the newest words, an answer SHALL scroll nothing, and the button `새 답 보기` SHALL stand over the lower edge of the conversation until its press or a scroll brought them to that answer.

#### Scenario: An answer while the person reads what was said before

- **WHEN** a long conversation stands, the server works on its last two requests, the person scrolls to its first words, the server answers the earlier of the two, and the person presses `새 답 보기`
- **THEN** the first words stay where they are until the press with the button over the lower edge of the conversation, and that answer is seen after it, without the button

#### Scenario: The person scrolls to the answer

- **WHEN** `새 답 보기` stands, and the person scrolls until the answer is seen
- **THEN** the button is gone

### Requirement: A screen reader is told a new answer

The conversation SHALL have the role `log` and the name `대화`, and what is new in it SHALL be added to what stands there, so that only the new is read out.

#### Scenario: An answer comes

- **WHEN** one request was answered, the person sends another, and the server answers it
- **THEN** the log of that name holds both, and the elements of the first are those of before

### Requirement: The chat is usable in each window and mode

The chat SHALL be light or dark as the person set their system, its texts SHALL have a contrast of 4.5 to 1 or more in both, and in a window of 320 pixels nothing SHALL have to be scrolled sideways. In a window that is lower than the chat needs, everything SHALL be reached by scrolling.

#### Scenario: Light and dark chat in a narrow window

- **WHEN** a chat with a part, words of 200 characters without a space, an answer and a sentence at the field stands in a window of 320 pixels, in the light mode and in the dark mode
- **THEN** the page is as wide as the window, its background is light in the first and dark in the second, and the texts and those of the buttons have that contrast in both

#### Scenario: A low window

- **WHEN** a chat with a conversation stands in a window of 320 by 160 pixels, and the person moves the focus with Tab through `새 대화`, the conversation, a button at a request, the field and `보내기`
- **THEN** each is seen when it has the focus, the buttons whole

### Requirement: The focus in the chat is seen

Each control of the chat and the conversation SHALL show with a line around them that they have the focus, with a contrast of 3 to 1 or more to the background.

#### Scenario: The focus goes through the chat

- **WHEN** the person presses Tab through the chat, in the light mode and in the dark mode
- **THEN** the line is around the one that has the focus, with that contrast, and nothing of the line is cut off

### Requirement: The chat ends with the pebble that it belongs to

When the extension is updated, loaded again or removed, the chat SHALL go.

#### Scenario: The extension is removed beside a chat

- **WHEN** a chat is open, and the extension is removed
- **THEN** no chat is there, and the window of the page is as wide as before the chat was opened

### Requirement: A pebble that was replaced opens no chat

When the extension was updated, loaded again or removed while pebble was on in a page, the press of `화면 전체에 말하기` SHALL say `pebble이 바뀌었어요. 페이지를 새로고침해 주세요` in the hint, with the button `새로고침`.

#### Scenario: The hint of a pebble that was removed

- **WHEN** pebble is on in a page, the extension is removed, and the person presses `화면 전체에 말하기` and then `새로고침`
- **THEN** the hint says that sentence, no chat is opened, and the page is loaded again after the second press

### Requirement: The chat holds the words about each part

With a server that keeps a draft, the words about each part SHALL stand in the chat of the tab too, though each part has a conversation of its own there. `새 대화` SHALL take them from the chat, and SHALL leave their pins.

#### Scenario: Two parts and the page with a draft

- **WHEN** a server that keeps a draft answered words about two parts and words of the chat, and the person presses `새 대화`
- **THEN** the chat held the three words with their answers in their order, and holds nothing after the press, and the two pins stand on the page
