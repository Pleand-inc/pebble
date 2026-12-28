# answers

## MODIFIED Requirements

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

After the answer `signed-out` the tooltip SHALL say `서버에 로그인되어 있지 않아요` with the button `로그인`. Its press SHALL open the address of the sign-in in a new tab right beside the tab of the page. The words SHALL stay, the tooltip SHALL then say `로그인한 뒤에 다시 보내 주세요` with the button `보내기`, and its press SHALL send the same request. While pebble goes on asking, the press of `로그인` SHALL leave the sentence and the button as they are.

#### Scenario: The sign-in is opened while pebble goes on asking

- **WHEN** the server answered `working` and then `signed-out`, and the person presses `로그인` and comes back without a sign-in
- **THEN** the tooltip says the first sentence with the button `로그인`

#### Scenario: The person signs in and sends again

- **WHEN** nobody is signed in and the person sends words in the first of three tabs, presses `로그인`, signs in in the new tab, comes back and presses `보내기`
- **THEN** the first sentence is shown and after the press on `로그인` the second, the new tab is the second one, the server gets the same request a second time, now with the cookie of the person, and its answer is shown

#### Scenario: A sign-in at another origin

- **WHEN** the server answers `signed-out` with an address of another origin
- **THEN** the tooltip says that the answer could not be read, no button `로그인` is shown, and no tab is opened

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
