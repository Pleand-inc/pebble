## MODIFIED Requirements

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

At a request with the answer `changed` without `see` the chat SHALL show the button `새로고침`, whose press SHALL load the page again. When the page that the request was about was loaded after the answer, the chat SHALL say `바꿨어요` without the button. While the tab shows another page, it SHALL say `바꿨어요. 보낸 페이지를 열면 보여요` without the button.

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
