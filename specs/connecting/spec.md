# connecting

## Purpose

The person says which server pebble sends to, in the options of pebble.

## Requirements

### Requirement: The person sets the address of one server

The options of pebble SHALL hold a field `서버 주소` and a button `연결`. A press of the button SHALL make the origin of the written address the server of pebble, in place of the one before, SHALL leave that origin in the field, and SHALL say `연결했어요. 페이지로 돌아가서 보내 주세요`. The server SHALL stay until the person changes or clears it.

#### Scenario: An address with more than an origin

- **WHEN** the person writes an address with a path, a query and a fragment into the field `서버 주소`, presses `연결`, and opens the options again
- **THEN** the sentence is shown after the press, and the field holds the origin of the address both times

#### Scenario: Another server in place of the first

- **WHEN** the person connects a server, connects another one, and then sends words
- **THEN** the words arrive at the second server, and nothing arrives at the first

#### Scenario: The browser starts again

- **WHEN** the person connects a server, ends the browser, starts it again and opens the options
- **THEN** the field holds the origin of the server

### Requirement: Only an address that is safe to send to is taken

An address SHALL be taken when it is of `https`, or of `http` on the host `localhost` or `127.0.0.1`, with any port. For everything else, an address without a scheme and one with a `*` in its host among them, the options SHALL say `https://로 시작하는 주소를 적어 주세요`, SHALL ask Chrome for nothing, and SHALL leave the server as it was.

#### Scenario: Addresses that are taken

- **WHEN** the person connects `https://example.com`, `https://example.com:8443`, `http://localhost:3000` and `http://127.0.0.1:3000`, one after the other
- **THEN** each becomes the server

#### Scenario: Addresses that are refused

- **WHEN** a server is connected and the person writes nothing, `example.com`, `http://example.com`, `https://*`, `https://*.example.com`, `ftp://example.com` and `chrome://version`, and presses `연결` after each
- **THEN** the sentence is shown each time, Chrome is asked for nothing, and the server is the one of before

### Requirement: pebble has access to its server and to the pages that the person allowed

At the press of `연결`, pebble SHALL ask Chrome for the access to the origin of the address, with its port, and for nothing else. It SHALL keep the access to the address of a page that the person allowed as long as that server stays. When another server is connected, it SHALL give back each access but that to the new server. An access that Chrome does not take back, as one that a manifest holds, SHALL keep the person neither from connecting a server nor from clearing it.

#### Scenario: The access of a server that is changed

- **WHEN** the person connects a server, and then another one
- **THEN** pebble has the access to the first origin alone after the first press, and to the second alone after the second

#### Scenario: The access to a page and another server

- **WHEN** the person allowed the access to the address of a page, connects the same server again, and then another one
- **THEN** pebble has the access to the page after the first press, and to the new server alone after the second, and asks for that of the page again when it is turned on there

#### Scenario: The person refuses the access

- **WHEN** a server is connected, the person connects another one, and refuses the access that Chrome asks about
- **THEN** the options say `접근을 허용하지 않아서 연결하지 못했어요`, and the server and the access are those of before

#### Scenario: A manifest that holds the host of the server

- **WHEN** pebble is loaded with a manifest that holds the host of the server without a port, and the person connects the server, sends words, presses `연결 해제` and sends words again
- **THEN** the options say that the server is connected, the first words arrive with the cookie of the person and the origin of the extension and are answered, the options say that the connection was ended, and the second words go nowhere

### Requirement: The person can clear the address

While pebble has a server, the options SHALL hold a button `연결 해제`. Its press SHALL leave pebble without a server and without access to any site, SHALL empty the field, and SHALL say `연결을 해제했어요`.

#### Scenario: The address is cleared

- **WHEN** the options are opened without a server, the person connects one, presses `연결 해제`, and then sends words in a page
- **THEN** the button is there only while the server is connected, the sentence is shown, the field is empty, pebble has access to no site, and the tooltip says that no server is connected

### Requirement: The options say what goes to the server

The options SHALL say, over the field, that turning pebble on takes the address of the page to this server, and that sending takes the picked part, the written words and what the page shows, in the name of the account that is signed in there.

#### Scenario: The options before and after a server is connected

- **WHEN** the person opens the options for the first time, and then connects a server
- **THEN** the sentence `pebble을 켜면 페이지 주소가 이 서버로 가요. 보내기를 누르면 고른 부분과 적은 내용, 화면에 있는 글과 모양도 가요. 이 서버에 로그인한 계정으로 보내요` stands over the field both times

### Requirement: The options are usable in each window and mode

The options SHALL be light or dark as the person set their system, their texts SHALL have a contrast of 4.5 to 1 or more in both, and in a window of 320 pixels nothing SHALL have to be scrolled sideways.

#### Scenario: Light and dark options in a narrow window

- **WHEN** the options stand with a sentence in a window of 320 pixels, in the light mode and in the dark mode
- **THEN** the page is as wide as the window, its background is light in the first and dark in the second, and the texts have that contrast in both

### Requirement: A sentence of the options moves nothing

A sentence that the options show SHALL move neither the field nor the button `연결`.

#### Scenario: A sentence comes in the options

- **WHEN** a sentence is shown after a press of `연결` and after one of `연결 해제`, in a window of 1,000 and in one of 320 pixels
- **THEN** the field and the button `연결` stand where they stood
