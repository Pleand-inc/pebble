## MODIFIED Requirements

### Requirement: The person opens a chat beside the page

The press of `화면 전체에 말하기`, which the bar of pebble holds, SHALL open a chat for that tab beside the page, with the heading `채팅`, a field named `이 페이지를 어떻게 바꿀까요?` that has the focus, and a button `보내기`. It SHALL cover nothing of the page, and the page SHALL not get the press. The chat SHALL be seen in no other tab. A press while the chat is open SHALL leave it as it is.

#### Scenario: The button of the hint

- **WHEN** pebble is on in one of two tabs, whose page listens to `pointerdown`, `focusin` and `click`, and the person presses `화면 전체에 말하기` there and then goes to the other tab
- **THEN** the chat with that heading, field and button is seen in the first tab and not in the second, the window of the page became narrower by the width of the chat, a letter that is typed goes into the field, nothing is picked, and none of the listeners ran

#### Scenario: The button is pressed again

- **WHEN** words stand in the field of an open chat, and the person presses `화면 전체에 말하기` again
- **THEN** the chat is open with its words

### Requirement: A conversation belongs to its tab

Each tab SHALL have a conversation of its own, and the chat of a tab SHALL show that of no other. It SHALL end when the tab is closed and when the browser ends.

#### Scenario: Two tabs

- **WHEN** the person opens a chat in each of two tabs and sends other words in each, and closes the first tab while the server works
- **THEN** each chat shows its own words alone, no question about the request of the first tab arrives after that, and pebble keeps nothing of the first tab

#### Scenario: What outlives the browser

- **WHEN** a request was answered in the chat with a draft, words stand in its field, and the person was asked for the access to the address
- **THEN** what pebble keeps beyond the end of the browser is the address of the server and the addresses at which it asked, and nothing else

### Requirement: The person loads the changed page from the chat

At a request with the answer `changed` without `see` and without a draft the chat SHALL show the button `새로고침`, whose press SHALL load the page again. When the page that the request was about was loaded after the answer, the chat SHALL say `바꿨어요` without the button. While the tab shows another page, it SHALL say `바꿨어요. 보낸 페이지를 열면 보여요` without the button.

#### Scenario: The page is loaded from the chat

- **WHEN** the server answered `changed`, a second passes, and the person presses `새로고침` in the chat
- **THEN** the page is the one of before until the press and is loaded again after it, and the chat then says `바꿨어요` without the button

#### Scenario: A change that is told beside another page

- **WHEN** the server answered `changed`, and the person opens another page of the site, and then the page that the words were about
- **THEN** the chat says the second sentence without the button on the other page, and `바꿨어요` after the return

### Requirement: A pebble that was replaced opens no chat

When the extension was updated, loaded again or removed while pebble was on in a page, the press of `화면 전체에 말하기` SHALL say `pebble이 바뀌었어요. 페이지를 새로고침해 주세요` in the hint, with the button `새로고침`.

#### Scenario: The hint of a pebble that was removed

- **WHEN** pebble is on in a page, the extension is removed, and the person presses `화면 전체에 말하기` and then `새로고침`
- **THEN** the hint says that sentence, no chat is opened, and the page is loaded again after the second press

## ADDED Requirements

### Requirement: The chat holds the words about each part

With a server that keeps a draft, the words about each part SHALL stand in the chat of the tab too, though each part has a conversation of its own there. `새 대화` SHALL take them from the chat, and SHALL leave their pins.

#### Scenario: Two parts and the page with a draft

- **WHEN** a server that keeps a draft answered words about two parts and words of the chat, and the person presses `새 대화`
- **THEN** the chat held the three words with their answers in their order, and holds nothing after the press, and the two pins stand on the page
